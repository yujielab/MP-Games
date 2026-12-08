/* 走遍美国： rules engine. No DOM here; the UI replays the events it returns. */
const ZB = (() => {
  'use strict';

  const N = 30;
  const RULES = {
    startCash: 1500,
    seatBonus: 100,                // each later seat starts with this much more, to offset moving later
    lap: 150,                      // paid each time a player passes or lands on the start
    gas: 60,                       // gas station fee, goes to the trip fund
    potSeed: 100,
    rate: [0.15, 0.75, 1.8, 3.5],  // toll as a share of price, by level
    upRate: 0.5,                   // upgrade cost as a share of price
    maxLv: 3,
    regionStep: 0.25,              // +25% toll per extra city owned in the same region
    park: [50, 100, 200, 350],     // park entry fee by number of parks owned
    sell: 0.5,
    maxRolls: 3,
    hardCap: 200,                  // an open-ended game still stops here
    takeover: true,                // a bankrupt player's property goes to the player they owe
    aiUp: 0.5,                     // share of its reserve a computer player keeps when upgrading
  };

  // 双人对决 (duel): only used when st.mode === 'duel'. See SPEC.md §2 and notes/engine.md for the tuning.
  const DUEL = {
    rounds: 30,                    // default length (the lobby offers roundOptions)
    roundOptions: [20, 30, 40],
    buyFactor: 1,                  // duel price = classic × this
    upFactor: 1,                   // duel upgrade cost = classic × this
    reactCost: 2,                  // ⚡ the owner pays for 加价
    reactFactor: 1.5,              // 加价: toll × this
    finalSnowFine: 200,            // final phase: snow / 护照过期 cost this (to the pot, unmultiplied) instead of a turn
    comebackFrom: 0.25,            // comeback only from round ceil(this × rounds)
    comebackGap: 600,              // ... and only when the worth gap is at least this
    startCash: 1500,
    seatBonus: 250,                // seat 1 starts with this much more (moving second)
    energy0: 5,                    // ⚡ at the start
    energyTurn: 2,                 // ⚡ at the start of each own turn
    energyMax: 12,
    multCost: { 1: 0, 2: 1, 3: 4, 5: 7 },  // x2 tuned from 2⚡ to 1⚡ so it is the cheap, safe bet and x3 the bold one
    mults: [1, 2, 3],
    multsFinal: [1, 2, 3, 5],
    potUp: 10,                     // trip fund growth at the start of every turn
    buyout: 1.5,                   // buyout cost = this × invested value (tuned from 2: see notes)
    raidMiss: 150,                 // a raid with nothing to hit pays this (×multiplier)
    shieldMax: 3,
    comeback: 0.8,                 // worth below this share of the opponent's → comeback
    comebackEnergy: 2,
    comebackLapBase: 400,
    comebackLapPerRound: 20,       // comeback lap bonus = base + this × rounds: 800 / 1000 / 1200 at 20 / 30 / 40 rounds
                                   // (added unmultiplied; only from round ceil(comebackFrom × rounds) with a real gap)
    finalShare: 0.15,              // final phase = this share of the rounds (3 at 20, 4 at 25, 5 at 30; at least 3)
    finalToll: 1.5,                // final phase tolls × this (2 with 加价 on top bankrupted too many)
    finalLap: 2,
    monopoly: 3,                   // complete regions needed for an instant win
    bountyTtl: 6,                  // rounds a bounty stays on the board unclaimed before it is replaced
    bountyMult: true,              // bounty cash claimed by the mover is multiplied by the move's multiplier
    lap: 100,                      // duel lap pay (classic: RULES.lap 150)
    bountyCash: 0.4,               // bounty cash prizes × this (the table in BOUNTIES is the classic-size prize)
    rate: [0.6, 1.1, 1.6, 2.0],    // duel toll share of price by level (classic RULES.rate is 0.15/0.75/1.8/3.5): flatter,
                                   // so money flows between the players often and a landmark is no instant knockout
    tollFactor: 0.7,               // duel tolls and park fees × this
  };

  // Bounties: need = progress to claim; prize = { cash, energy, shield }. x is the UI text.
  const BOUNTIES = {
    toll:   { x: '收一次过路费', need: 1, prize: { cash: 150, energy: 2 } },
    lap:    { x: '经过起点', need: 1, prize: { cash: 120, energy: 1 } },
    buy:    { x: '买下 2 处产业', need: 2, prize: { cash: 200 } },
    up:     { x: '升级一次城市', need: 1, prize: { cash: 150, energy: 1 } },
    double: { x: '掷出对子', need: 1, prize: { energy: 2, raid: 1 } },
    big:    { x: '一次掷出 10 点以上', need: 1, prize: { cash: 120, energy: 2 } },
    card:   { x: '抽一张机会/命运卡', need: 1, prize: { cash: 80, shield: 1 } },
    park:   { x: '停在国家公园', need: 1, prize: { cash: 100, energy: 2 } },
    mult:   { x: '用倍率掷一次骰子', need: 1, prize: { energy: 4 } },
    game:   { x: '玩一次小游戏', need: 1, prize: { cash: 150 } },
    raid:   { x: '拆迁成功一次', need: 1, prize: { cash: 200, shield: 1 } },
    pot:    { x: '领走旅行基金', need: 1, prize: { cash: 250 } },
    trio:   { x: '拥有同一地区 2 座城市', need: 1, prize: { cash: 200, energy: 2 } },
  };

  const LEVELS = ['地皮', '汽车旅馆', '大酒店', '城市地标'];

  const REGIONS = {
    ne:   { n: '东北走廊',   en: 'Northeast Corridor' },
    se:   { n: '东南阳光带', en: 'Sunbelt Southeast' },
    gulf: { n: '南方腹地',   en: 'Deep South' },
    sw:   { n: '西南荒漠',   en: 'Desert Southwest' },
    pac:  { n: '太平洋沿岸', en: 'Pacific Coast' },
    mid:  { n: '中部大陆',   en: 'Heartland' },
  };

  // t: start | city | park | event | gas | fly | pot | snow
  const SPACES = [
    { t: 'start', n: '肯尼迪机场', s: '起点', en: 'JFK Airport', ab: 'NY', st: '纽约州', d: '旅程从这里出发。每次经过都能领 $150 旅费。' },
    { t: 'city', g: 'ne', p: 200, n: '费城', en: 'Philadelphia', ab: 'PA', st: '宾夕法尼亚州', d: '自由钟与独立厅，《独立宣言》的诞生地。' },
    { t: 'city', g: 'ne', p: 240, n: '华盛顿', en: 'Washington', ab: 'DC', st: '哥伦比亚特区', d: '白宫、国会山与林肯纪念堂。' },
    { t: 'chance', n: '机会', road: '蓝岭公路', en: 'Blue Ridge Parkway', ab: 'VA', st: '弗吉尼亚州与北卡罗来纳州', d: '沿阿巴拉契亚山脊蜿蜒 755 公里的风景公路。停在这里抽一张机会卡，多半是好事。' },
    { t: 'park', p: 200, n: '大雾山', en: 'Great Smoky Mountains', ab: 'TN', st: '田纳西州与北卡罗来纳州', d: '全美游客最多的国家公园，山间晨雾如烟。' },
    { t: 'city', g: 'se', p: 140, n: '亚特兰大', en: 'Atlanta', ab: 'GA', st: '佐治亚州', d: '马丁·路德·金的故乡，1996 年办过奥运会。' },
    { t: 'gas', n: '加油站', en: 'Gas Station', ab: 'I-75', st: '75 号州际公路', d: '加满一箱油，油钱进入旅行基金。' },
    { t: 'city', g: 'se', p: 160, n: '奥兰多', en: 'Orlando', ab: 'FL', st: '佛罗里达州', d: '主题乐园之都，一年四季都是游客。' },
    { t: 'city', g: 'se', p: 220, n: '迈阿密', en: 'Miami', ab: 'FL', st: '佛罗里达州', d: '南海滩的阳光与装饰艺术老街。' },
    { t: 'fly', n: '卡纳维拉尔角', s: '航天中心', en: 'Cape Canaveral', ab: 'FL', st: '佛罗里达州', d: '阿波罗登月从这里出发。搭上火箭，直飞任意一站。' },
    { t: 'city', g: 'gulf', p: 120, n: '新奥尔良', en: 'New Orleans', ab: 'LA', st: '路易斯安那州', d: '爵士乐的故乡，法语区与狂欢节。' },
    { t: 'city', g: 'gulf', p: 140, n: '休斯敦', en: 'Houston', ab: 'TX', st: '得克萨斯州', d: '太空城，NASA 约翰逊航天中心所在地。' },
    { t: 'city', g: 'gulf', p: 140, n: '达拉斯', en: 'Dallas', ab: 'TX', st: '得克萨斯州', d: '牛仔、石油与得州烤肉。' },
    { t: 'fate', n: '命运', road: '66 号公路', en: 'Route 66', ab: 'NM', st: '新墨西哥州', d: '从芝加哥一路通到洛杉矶的“母亲之路”。停在这里抽一张命运卡，祸福难料。' },
    { t: 'park', p: 200, n: '大峡谷', en: 'Grand Canyon', ab: 'AZ', st: '亚利桑那州', d: '科罗拉多河切出的峡谷，长约 446 公里。' },
    { t: 'pot', n: '夏威夷', en: 'Hawaii', ab: 'HI', st: '夏威夷州', d: '在威基基海滩度假。停在这里，领走全部旅行基金。' },
    { t: 'city', g: 'sw', p: 200, n: '圣地亚哥', en: 'San Diego', ab: 'CA', st: '加利福尼亚州', d: '四季阳光的海滨城市，动物园闻名世界。' },
    { t: 'city', g: 'sw', p: 320, n: '洛杉矶', en: 'Los Angeles', ab: 'CA', st: '加利福尼亚州', d: '好莱坞与星光大道，天使之城。' },
    { t: 'city', g: 'sw', p: 260, n: '拉斯维加斯', s: '维加斯', en: 'Las Vegas', ab: 'NV', st: '内华达州', d: '沙漠里的不夜城。停在这里可以下注 $50，玩一局猜大小。' },
    { t: 'fun', n: '嘉年华', en: 'Desert Carnival', ab: 'NV', st: '内华达州', d: '沙漠公路边的游乐摊位。停在这里，挑一个小游戏免费玩。' },
    { t: 'park', p: 200, n: '优胜美地', en: 'Yosemite', ab: 'CA', st: '加利福尼亚州', d: '花岗岩巨壁酋长岩与半穹顶。' },
    { t: 'city', g: 'pac', p: 350, n: '旧金山', en: 'San Francisco', ab: 'CA', st: '加利福尼亚州', d: '金门大桥、缆车与渔人码头。' },
    { t: 'city', g: 'pac', p: 180, n: '波特兰', en: 'Portland', ab: 'OR', st: '俄勒冈州', d: '玫瑰之城，街角都是咖啡香。' },
    { t: 'city', g: 'pac', p: 280, n: '西雅图', en: 'Seattle', ab: 'WA', st: '华盛顿州', d: '太空针塔与派克市场，雨和咖啡之城。' },
    { t: 'snow', n: '阿拉斯加', en: 'Alaska', ab: 'AK', st: '阿拉斯加州', d: '暴风雪封路，要在这里多停一回合。' },
    { t: 'park', p: 200, n: '黄石', s: '黄石公园', en: 'Yellowstone', ab: 'WY', st: '怀俄明州', d: '世界第一座国家公园，老忠实泉按时喷发。' },
    { t: 'city', g: 'mid', p: 180, n: '丹佛', en: 'Denver', ab: 'CO', st: '科罗拉多州', d: '海拔正好一英里，落基山的门户。' },
    { t: 'city', g: 'mid', p: 280, n: '芝加哥', en: 'Chicago', ab: 'IL', st: '伊利诺伊州', d: '风城，摩天大楼的发源地。' },
    { t: 'city', g: 'ne', p: 300, n: '波士顿', en: 'Boston', ab: 'MA', st: '马萨诸塞州', d: '独立战争的摇篮，哈佛就在河对岸。' },
    { t: 'city', g: 'ne', p: 400, n: '纽约', en: 'New York', ab: 'NY', st: '纽约州', d: '自由女神、时代广场与中央公园。' },
  ];
  const SNOW = 24, VEGAS = 18, FUN = 19;

  // Effects shared by cards, choices and the wheel.
  // k: gain | pay | each+ | each- | prop | bonus | move | goto | park | snow | stuck | up | shield | steal | swap | tax | storm | fun | gamble | halfpot | none | choice
  // 机会: mostly good luck, some of it a choice. 命运: anything can happen, and it often involves the others.
  const CHANCE = [
    { n: '幸运观众', k: 'gain', a: 150, x: '在拉斯维加斯看秀，被抽中当幸运观众。' },
    { n: '摄影稿费', k: 'gain', a: 100, x: '你拍的大峡谷日落，被旅行杂志买下。' },
    { n: '航班超售', k: 'gain', a: 120, x: '航班超售，你自愿改签，拿到一笔补偿。' },
    { n: '刮刮乐', k: 'gain', a: 200, x: '加油站买的刮刮乐中奖了。' },
    { n: '感恩节', k: 'each+', a: 30, x: '感恩节到了，每位旅伴给你包个红包。' },
    { n: '房价上涨', k: 'bonus', a: 25, x: '房价上涨，名下每处产业给你分红。' },
    { n: '顺风车', k: 'move', a: 3, x: '搭上一辆顺风车。' },
    { n: '特价机票', k: 'goto', to: 21, x: '抢到特价机票，去旧金山看金门大桥。' },
    { n: '回去接机', k: 'goto', to: 0, x: '朋友来了，回肯尼迪机场接机。' },
    { n: '公园年票', k: 'park', x: '朋友送你一张年票，去最近的国家公园。' },
    { n: '市政表彰', k: 'up', x: '市政府表彰你的贡献，帮你扩建一处产业。' },
    { n: '酒店会员卡', k: 'shield', x: '拿到一张酒店会员卡，下一次过路费全免。' },
    { n: '嘉年华门票', k: 'fun', x: '捡到一张嘉年华门票，现在就挑一个小游戏玩。' },
    { n: '二手敞篷车', k: 'choice', x: '路边有人急着卖车，你可以转手赚一笔。', o: [
      { b: '稳赚 $80', k: 'gain', a: 80, x: '直接转手，稳赚 $80。' },
      { b: '赌一把', k: 'gamble', need: 4, a: 250, lose: 60, x: '掷一颗骰子，4 点以上赚 $250，否则赔 $60。' }] },
    { n: '旅行博主', k: 'choice', x: '一家酒店请你拍推广视频，报酬二选一。', o: [
      { b: '拿 $120', k: 'gain', a: 120, x: '拿 $120 现金。' },
      { b: '要会员卡', k: 'shield', x: '要一张会员卡，下一次过路费全免。' }] },
    { n: '独立日', k: 'goto', to: 2, x: '独立日到了，去华盛顿看烟花。' },
    // duel only (never in a classic deck; appended so classic card indexes stay the same)
    { n: '拆迁队', k: 'raid', duel: true, x: '你雇来一支拆迁队，挑对手的一座城市拆掉一层。' },
    { n: '拆迁队', k: 'raid', duel: true, x: '拆迁队整装待命，对手的哪座城市先倒？' },
    { n: '城市更新', k: 'raid', duel: true, x: '市政府批准了你的“城市更新”计划：对手的一座城市要拆掉一层。' },
    { n: '能量饮料', k: 'energy', a: 3, duel: true, x: '一罐冰镇能量饮料下肚，精神百倍。' },
  ];
  const FATE = [
    { n: '超速罚单', k: 'pay', a: 100, x: '高速公路上超速，吃了一张罚单。' },
    { n: '半路爆胎', k: 'pay', a: 80, x: '租来的车在 66 号公路上爆胎了。' },
    { n: '飓风季', k: 'prop', a: 25, x: '飓风季来了，给名下每处产业买保险。' },
    { n: '豪华派对', k: 'each-', a: 40, x: '你在游艇上开派对，请每位旅伴都来了。' },
    { n: '航班备降', k: 'snow', x: '航班遇上暴风雪，备降阿拉斯加。' },
    { n: '下错出口', k: 'move', a: -3, x: '下错了高速出口，倒回去三站。' },
    { n: '护照过期', k: 'stuck', x: '护照过期了，在原地等补办，停一回合。' },
    { n: '个人所得税', k: 'tax', a: 10, x: '报税季到了，交出现金的一成。' },
    { n: '富豪请客', k: 'steal', a: 100, x: '最有钱的旅伴心情好，请你 $100。' },
    { n: '拼车换位', k: 'swap', x: '和一位旅伴拼车，下车时你们换了位置。' },
    { n: '龙卷风', k: 'storm', x: '龙卷风扫过，棋盘上一栋建筑被刮掉一层。' },
    { n: '远房遗产', k: 'gain', a: 250, x: '远房亲戚给你留了一笔遗产。' },
    { n: '迷路了', k: 'goto', to: 0, x: '彻底迷路了，回到起点重新出发。' },
    { n: '行李丢失', k: 'pay', a: 60, x: '航空公司把你的行李弄丢了，只好重新买。' },
    { n: '赌城邀请', k: 'choice', x: '赌场寄来一张邀请函。', o: [
      { b: '去试试', k: 'gamble', need: 4, a: 200, lose: 100, x: '掷一颗骰子，4 点以上赢 $200，否则输 $100。' },
      { b: '不去', k: 'none', x: '扔掉邀请函，什么也不发生。' }] },
    { n: '岔路口', k: 'choice', x: '前面有个岔路口。', o: [
      { b: '抄近路', k: 'move', a: 4, x: '抄近路，前进四站。' },
      { b: '原地休息', k: 'gain', a: 50, x: '在路边休息，顺手卖了点纪念品，得 $50。' }] },
    // duel only
    { n: '地产风云', k: 'raid', duel: true, x: '地产圈风云突变，你抓住机会叫来拆迁队，对准对手的一座城市。' },
  ];

  // The carnival's prize wheel, clockwise from the top.
  const WHEEL = [
    { b: '+$50', k: 'gain', a: 50 },
    { b: '−$80', k: 'pay', a: 80 },
    { b: '+$100', k: 'gain', a: 100 },
    { b: '会员卡', k: 'shield' },
    { b: '+$200', k: 'gain', a: 200 },
    { b: '前进 3 站', k: 'move', a: 3 },
    { b: '半个基金', k: 'halfpot' },
    { b: '谢谢参与', k: 'none' },
  ];
  // In a duel the empty segment becomes a raid.
  const WHEEL_DUEL = WHEEL.map((w) => (w.k === 'none' ? { b: '拆迁队', k: 'raid' } : w));
  const wheelOf = (st) => (st && st.mode === 'duel' ? WHEEL_DUEL : WHEEL);

  // Quiz questions: the first answer is the right one. i is the stop whose picture goes with it.
  const QUIZ = [
    { i: 27, q: '哪座城市被叫作“风城”？', a: ['芝加哥', '丹佛', '波士顿', '西雅图'] },
    { i: 1, q: '自由钟和独立厅在哪座城市？', a: ['费城', '波士顿', '华盛顿', '纽约'] },
    { i: 26, q: '哪座城市的海拔正好是一英里？', a: ['丹佛', '拉斯维加斯', '达拉斯', '波特兰'] },
    { i: 25, q: '世界上第一座国家公园是哪一座？', a: ['黄石', '优胜美地', '大峡谷', '大雾山'] },
    { i: 14, q: '大峡谷是哪条河切出来的？', a: ['科罗拉多河', '密西西比河', '哥伦比亚河', '哈德逊河'] },
    { i: 10, q: '爵士乐的故乡是哪座城市？', a: ['新奥尔良', '休斯敦', '亚特兰大', '迈阿密'] },
    { i: 21, q: '金门大桥在哪座城市？', a: ['旧金山', '洛杉矶', '西雅图', '圣地亚哥'] },
    { i: 23, q: '太空针塔在哪座城市？', a: ['西雅图', '波特兰', '休斯敦', '芝加哥'] },
    { i: 9, q: '阿波罗登月的火箭从哪里发射？', a: ['卡纳维拉尔角', '休斯敦', '华盛顿', '拉斯维加斯'] },
    { i: 11, q: 'NASA 约翰逊航天中心在哪座城市？', a: ['休斯敦', '奥兰多', '达拉斯', '丹佛'] },
    { i: 5, q: '1996 年夏季奥运会在哪座美国城市举办？', a: ['亚特兰大', '洛杉矶', '芝加哥', '纽约'] },
    { i: 22, q: '哪座城市被叫作“玫瑰之城”？', a: ['波特兰', '西雅图', '圣地亚哥', '丹佛'] },
    { i: 29, q: '自由女神像立在哪座城市的港口？', a: ['纽约', '波士顿', '费城', '迈阿密'] },
    { i: 13, q: '66 号公路的东头起点是哪座城市？', a: ['芝加哥', '纽约', '达拉斯', '丹佛'] },
    { i: 24, q: '美国面积最大的州是哪一个？', a: ['阿拉斯加', '得克萨斯', '加利福尼亚', '蒙大拿'] },
    { i: 15, q: '美国唯一由群岛组成的州是哪一个？', a: ['夏威夷', '阿拉斯加', '佛罗里达', '缅因'] },
    { i: 20, q: '酋长岩和半穹顶在哪座国家公园？', a: ['优胜美地', '黄石', '大峡谷', '大雾山'] },
    { i: 4, q: '全美游客最多的国家公园是哪一座？', a: ['大雾山', '大峡谷', '黄石', '优胜美地'] },
    { i: 28, q: '哈佛大学在哪座城市旁边？', a: ['波士顿', '纽约', '费城', '芝加哥'] },
    { i: 17, q: '好莱坞在哪座城市？', a: ['洛杉矶', '旧金山', '拉斯维加斯', '圣地亚哥'] },
    { i: 2, q: '美国的首都是哪里？', a: ['华盛顿', '纽约', '费城', '波士顿'] },
    { i: 19, q: '北美最热、海拔最低的地方在哪里？', a: ['死亡谷', '大峡谷', '拉斯维加斯', '休斯敦'] },
    { i: 25, q: '黄石公园里按时喷发的著名喷泉叫什么？', a: ['老忠实泉', '大棱镜泉', '蒸汽船泉', '城堡泉'] },
    { i: 0, q: '肯尼迪国际机场在哪座城市？', a: ['纽约', '华盛顿', '波士顿', '芝加哥'] },
  ];
  const QUIZ_PRIZE = 100;
  const HILO = { stake: 50, first: 50, steps: 3 }; // Vegas: stake $50, double on every right guess. Carnival: free, first right guess wins $50.

  let rnd = Math.random;
  const setRandom = (fn) => { rnd = fn || Math.random; };
  const die = () => 1 + Math.floor(rnd() * 6);
  const shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  // Ring layout on a 7 x 10 grid, clockwise from the top-right corner.
  const cellPos = (i) => {
    if (i <= 9) return { c: 6, r: i };
    if (i <= 15) return { c: 15 - i, r: 9 };
    if (i <= 24) return { c: 0, r: 24 - i };
    return { c: i - 24, r: 0 };
  };

  // Cards in a deck for a mode: the duel-only cards are appended to CHANCE / FATE but never dealt in classic.
  const deckSize = (mode, deck) => (deck === 'fate' ? FATE : CHANCE).filter((c) => mode === 'duel' || !c.duel).length;
  const ownable = (i) => SPACES[i].t === 'city' || SPACES[i].t === 'park';

  function newGame(cfg) {
    const duel = cfg.mode === 'duel';
    if (duel && cfg.players.length !== 2) throw new Error('a duel needs exactly 2 players');
    const cash0 = duel ? DUEL.startCash : RULES.startCash, bonus = duel ? DUEL.seatBonus : RULES.seatBonus;
    const players = cfg.players.map((p, i) => ({
      id: i, name: p.name, ai: !!p.ai, cash: cash0 + i * bonus, pos: 0, skip: 0,
      out: false, outAt: 0, laps: 0, risk: p.ai ? 0.75 + rnd() * 0.6 : 1, shield: 0,
    }));
    const chance = CHANCE.map((_, i) => i).filter((i) => duel || !CHANCE[i].duel);
    const fate = FATE.map((_, i) => i).filter((i) => duel || !FATE[i].duel);
    const st = {
      v: 2, players,
      owner: new Array(N).fill(-1), level: new Array(N).fill(0),
      pot: RULES.potSeed,
      decks: { chance: { list: shuffle(chance), pos: 0 }, fate: { list: shuffle(fate), pos: 0 }, quiz: { list: shuffle(QUIZ.map((_, i) => i)), pos: 0 } },
      cur: 0, round: 1, rounds: cfg.rounds || 0, rolls: 0, dice: [0, 0],
      queue: [{ op: 'turn' }], wait: null, over: null, tick: 0,
      stats: players.map(newStats),
    };
    if (duel) {
      st.mode = 'duel';
      st.rounds = cfg.rounds || DUEL.rounds;
      st.finalFrom = Math.max(1, st.rounds - finalRounds(st.rounds) + 1);
      st.comebackLap = Math.round((DUEL.comebackLapBase + DUEL.comebackLapPerRound * st.rounds) / 50) * 50;
      st.final = false;
      st.mult = 1;
      for (const p of players) { p.energy = DUEL.energy0; p.cb = false; p.prem = 0; }
      st.decks.bounty = { list: shuffle(Object.keys(BOUNTIES)), pos: 0 };
      st.bounties = [];
      for (let b = 0; b < 3; b++) st.bounties.push(newBounty(st));
    }
    return st;
  }

  const hasPair = (st, pid) => Object.keys(REGIONS).some((g) => countRegion(st, pid, g) >= 2);
  const finalRounds = (rounds) => Math.max(3, Math.round(rounds * DUEL.finalShare));

  function newBounty(st) {
    const d = st.decks.bounty, onBoard = st.bounties.map((b) => b.id);
    for (let tries = 0; tries < 40; tries++) {
      if (d.pos >= d.list.length) { shuffle(d.list); d.pos = 0; }
      const id = d.list[d.pos++];
      if (onBoard.indexOf(id) >= 0) continue;
      // never a bounty somebody already meets: it would be a free prize, not a race
      if (id === 'trio' && st.players.some((p) => hasPair(st, p.id))) continue;
      const B = BOUNTIES[id];
      const prize = Object.assign({}, B.prize);
      if (prize.cash) prize.cash = Math.round((prize.cash * DUEL.bountyCash) / 10) * 10;
      return { id, need: B.need, have: [0, 0], prize, ttl: DUEL.bountyTtl };
    }
    throw new Error('bounty deck');
  }

  const snap = (st) => {
    const s = {
      cash: st.players.map((p) => p.cash), pos: st.players.map((p) => p.pos),
      skip: st.players.map((p) => p.skip), out: st.players.map((p) => p.out), shield: st.players.map((p) => p.shield),
      owner: st.owner.slice(), level: st.level.slice(), pot: st.pot, cur: st.cur, round: st.round,
    };
    if (st.mode === 'duel') {
      s.mode = st.mode; s.final = st.final; s.mult = st.mult; s.rounds = st.rounds; s.finalFrom = st.finalFrom; s.comebackLap = st.comebackLap;
      s.energy = st.players.map((p) => p.energy);
      s.stats = st.stats.map((x) => Object.assign({}, x));
      s.bounties = st.bounties.map((b) => ({ id: b.id, need: b.need, have: b.have.slice(), prize: Object.assign({}, b.prize), ttl: b.ttl }));
    }
    return s;
  };

  // ---- money maths
  const round5 = (x) => Math.max(5, Math.round(x / 5) * 5);
  const countRegion = (st, pid, g) => SPACES.reduce((k, s, i) => k + (s.t === 'city' && s.g === g && st.owner[i] === pid ? 1 : 0), 0);
  const countParks = (st, pid) => SPACES.reduce((k, s, i) => k + (s.t === 'park' && st.owner[i] === pid ? 1 : 0), 0);
  const regionSize = (g) => SPACES.filter((s) => s.t === 'city' && s.g === g).length;
  // Pass the state (or a snapshot) as the 4th argument to get duel tolls.
  const tollF = (st) => (st && st.mode === 'duel' ? DUEL.tollFactor : 1);
  const rateOf = (st) => (st && st.mode === 'duel' && DUEL.rate ? DUEL.rate : RULES.rate);
  const cityToll = (price, lv, k, st) => round5(price * rateOf(st)[lv] * (1 + RULES.regionStep * (Math.max(1, k) - 1)) * tollF(st));
  const parkFee = (n, st) => round5(RULES.park[n - 1] * tollF(st));
  // Prices and upgrade costs; pass the state (or a snapshot) to get duel prices.
  const r10 = (x) => Math.round(x / 10) * 10;
  const priceOf = (i, st) => (st && st.mode === 'duel' ? r10(SPACES[i].p * DUEL.buyFactor) : SPACES[i].p);
  const upCost = (i, st) => {
    const c = r10(SPACES[i].p * RULES.upRate);
    return st && st.mode === 'duel' ? r10(c * DUEL.upFactor) : c;
  };
  const invested = (st, i) => priceOf(i, st) + st.level[i] * upCost(i, st);
  function toll(st, i) {
    const s = SPACES[i], o = st.owner[i];
    if (o < 0) return 0;
    if (s.t === 'park') return parkFee(countParks(st, o), st);
    return cityToll(s.p, st.level[i], countRegion(st, o, s.g), st);
  }
  // Selling goes one step at a time: a level first, the deed last.
  const sellValue = (st, i) => Math.round((st.level[i] > 0 ? upCost(i, st) : priceOf(i, st)) * RULES.sell);
  const owned = (st, pid) => st.owner.reduce((a, o, i) => (o === pid ? a.concat(i) : a), []);
  const liquid = (st, pid) => owned(st, pid).reduce((a, i) => a + Math.round(invested(st, i) * RULES.sell), 0);
  const worth = (st, pid) => st.players[pid].cash + owned(st, pid).reduce((a, i) => a + invested(st, i), 0);

  // ---- engine
  function finish(st, why, emit, extra) {
    const rank = st.players
      .map((p) => ({ p: p.id, worth: p.out ? 0 : worth(st, p.id), out: p.out, outAt: p.outAt }))
      .sort((a, b) => (a.out - b.out) || (a.out ? b.outAt - a.outAt : b.worth - a.worth));
    if (extra && typeof extra.p === 'number') {
      // a monopoly wins outright, whatever the worth says
      const k = rank.findIndex((r) => r.p === extra.p);
      rank.unshift(rank.splice(k, 1)[0]);
    }
    const ws = st.players.map((p) => (p.out ? 0 : worth(st, p.id)));
    const more = Object.assign({}, extra || {});
    if (duel(st)) { more.worth = ws; more.margin = rank[0].worth - rank[1].worth; }
    st.over = Object.assign({ why, rank, worth: ws }, more);
    st.wait = null;
    st.queue = [];
    // classic keeps its event exactly as before; the worth list is in st.over
    emit('over', Object.assign({ why, rank }, more));
  }

  function bankrupt(st, p, to, emit) {
    const props = owned(st, p.id);
    let total = p.cash;
    if (typeof to === 'number' && RULES.takeover) {
      // the creditor takes over everything, buildings included
      for (const i of props) st.owner[i] = to;
      st.players[to].cash += total;
    } else {
      for (const i of props) {
        total += Math.round(invested(st, i) * RULES.sell);
        st.owner[i] = -1;
        st.level[i] = 0;
      }
      if (typeof to === 'number') st.players[to].cash += total;
      else st.pot += total;
    }
    p.cash = 0;
    p.out = true;
    p.outAt = ++st.tick;
    emit('bust', { p: p.id, to, amt: total, props: typeof to === 'number' && RULES.takeover ? props : [] });
    if (st.players.filter((q) => !q.out).length <= 1) finish(st, 'last', emit);
  }

  function draw(st, name) {
    const d = st.decks[name];
    if (d.pos >= d.list.length) { shuffle(d.list); d.pos = 0; }
    return d.list[d.pos++];
  }
  // In a duel the mover's multiplier applies to cash the mover receives during the move.
  const multFor = (st, pid) => (st.mode === 'duel' && st.mult > 1 && pid === st.cur ? st.mult : 1);
  const gain = (st, p, amt, emit, why) => {
    const d = { p: p.id, amt, why }, m = multFor(st, p.id);
    if (m > 1) { d.amt = amt * m; d.m = m; }
    p.cash += d.amt;
    credit(st, p.id, d.amt);
    emit('gain', d);
  };

  // ---- per-player stats (state only; in the snapshot in a duel)
  const newStats = () => ({ tollsIn: 0, tollsOut: 0, biggest: 0, bounties: 0, raids: 0, blocks: 0, buyouts: 0, maxMult: 1, laps: 0, multRolls: 0, reacts: 0 });
  function stat(st, pid, k, v) { if (st.stats && st.stats[pid]) st.stats[pid][k] += v === undefined ? 1 : v; }
  // a cash gain of any kind: keeps the biggest
  function credit(st, pid, amt) { if (st.stats && st.stats[pid] && amt > st.stats[pid].biggest) st.stats[pid].biggest = amt; }

  // ---- duel helpers
  const duel = (st) => st.mode === 'duel';
  function addEnergy(st, p, amt, why, emit, always) {
    const n = Math.min(DUEL.energyMax, p.energy + amt), got = n - p.energy;
    p.energy = n;
    if (got > 0 || always) emit('energy', { p: p.id, amt: got, n, why });
  }
  function addShield(st, p) {
    if (!duel(st)) { p.shield++; return; }
    p.shield = Math.min(DUEL.shieldMax, p.shield + 1);
  }
  // Progress on bounty `id` for player pid; claims it when complete.
  // noMult: the bounty was not completed by the move itself (e.g. a refill that is met on the spot).
  // only: if given, a Set of the bounty objects that may progress (e.g. those on the board before the dice were thrown)
  function progress(st, pid, id, emit, n, noMult, only) {
    if (!duel(st) || st.over) return;
    const p = st.players[pid];
    if (p.out) return;
    for (let b = 0; b < st.bounties.length; b++) {
      const B = st.bounties[b];
      if (B.id !== id || (only && !only.has(B))) continue;
      const before = B.have[pid];
      B.have[pid] = Math.min(B.need, B.have[pid] + (n || 1));
      if (B.have[pid] >= B.need) claim(st, pid, b, emit, noMult);
      else if (B.have[pid] > before) emit('bounty-progress', { p: pid, b, id, have: B.have[pid] });
    }
  }
  function claim(st, pid, b, emit, noMult) {
    const p = st.players[pid], B = st.bounties[b], pr = Object.assign({ cash: 0, energy: 0, shield: 0, raid: 0 }, B.prize);
    const m = noMult ? 1 : multFor(st, pid), d = { p: pid, b, id: B.id, prize: pr };
    if (m > 1 && pr.cash && DUEL.bountyMult) { pr.cash *= m; d.m = m; } // cash won during a multiplied move is multiplied too
    if (pr.cash) { p.cash += pr.cash; credit(st, pid, pr.cash); }
    stat(st, pid, 'bounties');
    if (pr.shield) addShield(st, p);
    const e0 = p.energy;
    if (pr.energy) p.energy = Math.min(DUEL.energyMax, p.energy + pr.energy);
    emit('bounty', d);
    if (pr.energy) emit('energy', { p: pid, amt: p.energy - e0, n: p.energy, why: 'bounty' });
    st.bounties[b] = newBounty(st);
    emit('bounty-new', { b, id: st.bounties[b].id });
    // a raid prize is played right away (or as soon as the current decision is made)
    if (pr.raid) { if (!st.wait) startRaid(st, p, emit); else st.queue.unshift({ op: 'raid', p: pid }); }
    // a fresh 'trio' can already be met
    if (st.bounties[b].id === 'trio') checkOwn(st, emit, pid, true);
  }
  // A new round: bounties nobody finished for a while are swapped for fresh ones.
  function expireBounties(st, emit) {
    for (let b = 0; b < st.bounties.length; b++) {
      if (--st.bounties[b].ttl > 0) continue;
      st.bounties[b] = newBounty(st);
      emit('bounty-new', { b, id: st.bounties[b].id, expired: true });
    }
    if (st.bounties.some((B) => B.id === 'trio')) checkOwn(st, emit, st.cur, true);
  }

  // Ownership changed: the 'trio' bounty and the monopoly win.
  function checkOwn(st, emit, first, noMult) {
    if (!duel(st) || st.over) return;
    const order = first === 1 ? [1, 0] : [0, 1];
    for (const pid of order) {
      if (st.players[pid].out) continue;
      if (st.bounties.some((B) => B.id === 'trio')) {
        const two = Object.keys(REGIONS).some((g) => countRegion(st, pid, g) >= 2);
        if (two) progress(st, pid, 'trio', emit, 1, noMult);
      }
    }
    for (const pid of order) {
      if (st.players[pid].out) continue;
      const regions = Object.keys(REGIONS).filter((g) => countRegion(st, pid, g) === regionSize(g));
      if (regions.length >= DUEL.monopoly) { finish(st, 'monopoly', emit, { p: pid, regions }); return; }
    }
  }
  const oppOf = (st, pid) => st.players[1 - pid];
  // Final phase: snow / 护照过期 cost a fine to the trip fund instead of a turn.
  function finalFine(st, p, t, emit) {
    const fine = DUEL.finalSnowFine;
    emit(t, { p: p.id, fine });
    st.queue.unshift({ op: 'charge', p: p.id, amt: fine, to: 'pot', why: 'fine', mx: true });
  }
  // Worth for the comeback check: a buyout's premium (price above the invested value) is a trade, not a loss,
  // so it cannot be used to fall behind on purpose.
  const cbWorth = (st, p) => worth(st, p.id) + (p.prem || 0);
  // Comeback: from round ceil(comebackFrom × rounds), worth below comeback × the opponent's and at least comebackGap behind.
  function comebackNow(st, p, o) {
    if (st.round < Math.ceil(DUEL.comebackFrom * st.rounds)) return false;
    const a = cbWorth(st, p), b = cbWorth(st, o);
    return a < DUEL.comeback * b && b - a >= DUEL.comebackGap;
  }
  const raidOpts = (st, pid) => SPACES.map((_, i) => i).filter((i) => SPACES[i].t === 'city' && st.owner[i] >= 0 && st.owner[i] !== pid);
  function startRaid(st, p, emit) {
    const opts = raidOpts(st, p.id);
    if (opts.length) { st.wait = { k: 'raid', p: p.id, opts }; return; }
    const m = multFor(st, p.id), amt = DUEL.raidMiss * m;
    p.cash += amt;
    credit(st, p.id, amt);
    const d = { p: p.id, amt };
    if (m > 1) d.m = m;
    emit('raid-miss', d);
  }
  function doRaid(st, p, i, emit) {
    const oid = st.owner[i], o = st.players[oid];
    if (o.shield > 0) {
      o.shield--;
      stat(st, oid, 'blocks');
      emit('raid-block', { p: p.id, i, o: oid });
      return;
    }
    if (st.level[i] > 0) st.level[i]--;
    else st.owner[i] = -1;
    stat(st, p.id, 'raids');
    emit('raid', { p: p.id, i, o: oid, lv: st.owner[i] < 0 ? -1 : st.level[i] });
    progress(st, p.id, 'raid', emit);
  }
  const buyoutCost = (st, i) => Math.round((DUEL.buyout * invested(st, i)) / 10) * 10;

  // Apply one effect (from a card, a choice or the wheel). Anything that moves money through a player who may be
  // short goes through the queue, so it can stop for selling.
  function effect(st, p, c, emit) {
    if (st.over) return;
    const others = st.players.filter((q) => !q.out && q.id !== p.id);
    const q = [];
    switch (c.k) {
      case 'gain': gain(st, p, c.a, emit); break;
      case 'pay': q.push({ op: 'charge', p: p.id, amt: c.a, to: 'pot', why: 'card' }); break;
      case 'each+': others.forEach((o) => q.push({ op: 'charge', p: o.id, amt: c.a, to: p.id, why: 'gift' })); break;
      case 'each-': others.forEach((o) => q.push({ op: 'charge', p: p.id, amt: c.a, to: o.id, why: 'gift' })); break;
      case 'prop': {
        const n = owned(st, p.id).length;
        if (n) q.push({ op: 'charge', p: p.id, amt: c.a * n, to: 'pot', why: 'card' });
        else emit('note', { p: p.id, x: 'noprop' });
        break;
      }
      case 'bonus': {
        const n = owned(st, p.id).length;
        if (n) gain(st, p, c.a * n, emit); else emit('note', { p: p.id, x: 'nobonus' });
        break;
      }
      case 'tax': {
        const amt = Math.floor((p.cash * c.a) / 100 / 5) * 5;
        if (amt > 0) q.push({ op: 'charge', p: p.id, amt, to: 'pot', why: 'tax' });
        else emit('note', { p: p.id, x: 'notax' });
        break;
      }
      case 'steal': {
        const rich = others.slice().sort((x, y) => y.cash - x.cash)[0];
        if (rich) q.push({ op: 'charge', p: rich.id, amt: c.a, to: p.id, why: 'gift' });
        break;
      }
      case 'move': q.push({ op: 'move', p: p.id, n: c.a }, { op: 'land', p: p.id }); break;
      case 'goto': q.push({ op: 'move', p: p.id, n: (c.to - p.pos + N) % N }, { op: 'land', p: p.id }); break;
      case 'park': {
        let n = 1;
        while (SPACES[(p.pos + n) % N].t !== 'park') n++;
        q.push({ op: 'move', p: p.id, n }, { op: 'land', p: p.id });
        break;
      }
      case 'snow': q.push({ op: 'jump', p: p.id, to: SNOW, why: 'snow' }, { op: 'land', p: p.id }); break;
      case 'stuck':
        if (duel(st) && st.final) { finalFine(st, p, 'stuck', emit); return; }
        p.skip = 1; emit('stuck', { p: p.id }); break;
      case 'swap': {
        const mate = others[Math.floor(rnd() * others.length)];
        if (!mate) break;
        const a = p.pos, b = mate.pos;
        p.pos = b; mate.pos = a;
        emit('swap', { p: p.id, with: mate.id, from: a, to: b });
        if (a !== b) q.push({ op: 'land', p: p.id });
        break;
      }
      case 'storm': {
        const built = SPACES.map((_, i) => i).filter((i) => st.level[i] > 0);
        if (!built.length) { emit('calm', { p: p.id }); break; }
        const i = built[Math.floor(rnd() * built.length)];
        st.level[i]--;
        emit('storm', { p: p.id, i, o: st.owner[i], lv: st.level[i] });
        break;
      }
      case 'up': {
        const best = owned(st, p.id)
          .filter((i) => SPACES[i].t === 'city' && st.level[i] < RULES.maxLv)
          .sort((a, b) => SPACES[b].p - SPACES[a].p)[0];
        if (best === undefined) gain(st, p, 50, emit, 'noup');
        else { st.level[best]++; emit('up', { p: p.id, i: best, amt: 0, lv: st.level[best], free: true }); progress(st, p.id, 'up', emit); }
        break;
      }
      case 'shield': addShield(st, p); emit('shield', { p: p.id, n: p.shield }); break;
      case 'raid': startRaid(st, p, emit); break;
      case 'energy': if (duel(st)) addEnergy(st, p, c.a, 'card', emit, true); break;
      case 'halfpot': {
        const amt = Math.floor(st.pot / 2 / 5) * 5;
        st.pot -= amt;
        if (amt) gain(st, p, amt, emit, 'pot'); else emit('note', { p: p.id, x: 'nopot' });
        break;
      }
      case 'gamble': {
        const d = die(), ok = d >= c.need;
        emit('gamble', { p: p.id, d, ok, amt: ok ? c.a : c.lose });
        if (ok) gain(st, p, c.a, emit); else q.push({ op: 'charge', p: p.id, amt: c.lose, to: 'pot', why: 'bet' });
        break;
      }
      case 'fun': st.wait = { k: 'fun', p: p.id }; break;
      case 'choice': st.wait = { k: 'pick', p: p.id, deck: c.deck, c: c.ci }; break;
      case 'none': emit('none', { p: p.id }); break;
    }
    st.queue.unshift(...q);
  }

  function drawCard(st, p, name, emit) {
    const ci = draw(st, name), c = (name === 'fate' ? FATE : CHANCE)[ci];
    emit('card', { p: p.id, deck: name, c: ci });
    progress(st, p.id, 'card', emit);
    effect(st, p, Object.assign({ deck: name, ci }, c), emit);
  }

  // Pay out a hi-lo game. In a duel the multiplier applies to the winnings only: a Vegas stake comes back as it was.
  // Returns the amount paid.
  // What stopping now would pay (duel: stake back as it was, winnings above it × the multiplier).
  function hiloPayout(st, p, win, stake) {
    if (!duel(st)) return win;
    const back = Math.min(stake, win), profit = win - back;
    return back + profit * (profit > 0 ? multFor(st, p.id) : 1);
  }
  function hiloWait(st, p, c, win, step, stake) {
    const w = { k: 'hilo', p: p.id, card: c, win, step, stake };
    if (duel(st)) w.pay = hiloPayout(st, p, win, stake);
    return w;
  }
  function hiloPay(st, p, win, stake, emit) {
    if (!duel(st)) { if (win > 0) gain(st, p, win, emit, 'hilo'); return win; }
    const back = Math.min(stake, win), profit = win - back, m = multFor(st, p.id);
    const d = { p: p.id, amt: back + profit * (profit > 0 ? m : 1), why: 'hilo' };
    if (m > 1 && profit > 0) d.m = m;
    if (d.amt > 0) { p.cash += d.amt; credit(st, p.id, d.amt); emit('gain', d); }
    return d.amt;
  }

  function quizWait(st, p) {
    const qi = draw(st, 'quiz');
    return { k: 'quiz', p: p.id, q: qi, opts: shuffle([0, 1, 2, 3]) };
  }
  // a playing card's value, 1 (ace) to 13 (king)
  const card = () => 1 + Math.floor(rnd() * 13);

  const finalTollOf = (amt) => round5(amt * DUEL.finalToll);
  // Duel: final ×2 on tolls and the move's multiplier, once per charge (a charge is retried after selling).
  function scaleCharge(st, op) {
    if (op.mx) return;
    op.mx = true;
    if (op.why === 'toll' && st.final) { op.amt = finalTollOf(op.amt); op.x = DUEL.finalToll; }
    const m = st.mult > 1 && (op.p === st.cur || op.to === st.cur) ? st.mult : 1;
    if (m > 1) { op.amt *= m; op.m = m; }
  }

  function rollWait(st, p, again) {
    const w = { k: 'roll', p: p.id };
    if (again) w.again = true;
    if (duel(st)) w.mults = (st.final ? DUEL.multsFinal : DUEL.mults).slice();
    return w;
  }

  const OPS = {
    raid(st, op, emit) {
      const p = st.players[op.p];
      if (!p.out) startRaid(st, p, emit);
    },

    turn(st, op, emit) {
      const p = st.players[st.cur];
      st.rolls = 0;
      if (duel(st)) {
        st.mult = 1;
        if (!st.final && st.round >= st.finalFrom) { st.final = true; emit('final', { round: st.round }); }
      }
      emit('turn', { p: p.id });
      if (duel(st)) {
        st.pot += DUEL.potUp;
        emit('potup', { amt: DUEL.potUp, pot: st.pot });
        addEnergy(st, p, DUEL.energyTurn, 'turn', emit);
        const o = oppOf(st, p.id);
        p.cb = comebackNow(st, p, o);
        if (p.cb) addEnergy(st, p, DUEL.comebackEnergy, 'comeback', emit, true);
      }
      if (p.skip > 0) {
        p.skip--;
        emit('skip', { p: p.id });
        st.queue.unshift({ op: 'next' });
        return;
      }
      st.wait = rollWait(st, p, false);
    },

    move(st, op, emit) {
      const p = st.players[op.p];
      if (p.out || !op.n) return;
      const from = p.pos, path = [], dir = op.n > 0 ? 1 : -1;
      let lap = false;
      for (let i = 0; i < Math.abs(op.n); i++) {
        p.pos = (p.pos + dir + N) % N;
        path.push(p.pos);
        if (dir > 0 && p.pos === 0) lap = true;
      }
      emit('move', { p: p.id, from, to: p.pos, path });
      if (lap) {
        const d = { p: p.id, amt: duel(st) ? DUEL.lap : RULES.lap };
        if (duel(st)) {
          if (st.final) { d.amt *= DUEL.finalLap; d.x = DUEL.finalLap; }
          const m = multFor(st, p.id);
          if (m > 1) { d.amt *= m; d.m = m; }
          // the comeback part is added last: neither the multiplier nor the final ×2 applies to it
          if (p.cb) { d.amt += st.comebackLap; d.cb = st.comebackLap; }
        }
        p.cash += d.amt; p.laps++;
        stat(st, p.id, 'laps');
        credit(st, p.id, d.amt);
        emit('lap', d);
        progress(st, p.id, 'lap', emit);
      }
      // An own city passed on the way can be upgraded too: the last one passed is offered, once the stop landed on is dealt with.
      if (dir > 0) {
        const passed = path.slice(0, -1).filter((i) => SPACES[i].t === 'city' && st.owner[i] === p.id && st.level[i] < RULES.maxLv);
        if (passed.length) {
          const k = st.queue.findIndex((q) => q.op === 'land' && q.p === p.id);
          st.queue.splice(k < 0 ? 0 : k + 1, 0, { op: 'passup', p: p.id, i: passed[passed.length - 1] });
        }
      }
    },

    passup(st, op, emit) {
      const p = st.players[op.p], i = op.i, c = upCost(i, st);
      if (p.out || st.owner[i] !== p.id || st.level[i] >= RULES.maxLv || p.cash < c) return;
      st.wait = { k: 'up', p: p.id, i, cost: c, pass: true };
    },

    jump(st, op, emit) {
      const p = st.players[op.p];
      if (p.out) return;
      const from = p.pos;
      p.pos = op.to;
      emit('jump', { p: p.id, from, to: op.to, why: op.why });
    },

    land(st, op, emit) {
      const p = st.players[op.p];
      if (p.out) return;
      const i = p.pos, s = SPACES[i];
      // after whatever happens at Vegas, the table is open
      if (i === VEGAS) st.queue.unshift({ op: 'casino', p: p.id });
      switch (s.t) {
        case 'city':
        case 'park': {
          const o = st.owner[i];
          if (s.t === 'park') progress(st, p.id, 'park', emit);
          if (o < 0) {
            const price = priceOf(i, st);
            if (p.cash >= price) st.wait = duel(st) ? { k: 'buy', p: p.id, i, cost: price } : { k: 'buy', p: p.id, i };
            else emit('poor', { p: p.id, i });
          } else if (o === p.id) {
            const c = upCost(i, st);
            if (s.t === 'city' && st.level[i] < RULES.maxLv && p.cash >= c) st.wait = { k: 'up', p: p.id, i, cost: c };
            else emit('home', { p: p.id, i });
          } else {
            const op = { op: 'charge', p: p.id, amt: toll(st, i), to: o, why: 'toll', i };
            if (duel(st)) {
              scaleCharge(st, op);
              // 加价: the owner may spend energy to raise the toll (pointless against a shield, so not offered then)
              if (s.t === 'city' && st.players[o].energy >= DUEL.reactCost && p.shield === 0 && op.amt > 0) {
                op.react = 'ask';
                st.wait = { k: 'react', p: o, i, amt: op.amt };
              }
            }
            st.queue.unshift(op);
          }
          break;
        }
        case 'chance': drawCard(st, p, 'chance', emit); break;
        case 'fate': drawCard(st, p, 'fate', emit); break;
        case 'fun': st.wait = { k: 'fun', p: p.id }; break;
        case 'gas': st.queue.unshift({ op: 'charge', p: p.id, amt: RULES.gas, to: 'pot', why: 'gas', i }); break;
        case 'fly': {
          const opts = SPACES.map((_, j) => j).filter((j) => ownable(j) && (st.owner[j] < 0 || st.owner[j] === p.id));
          if (duel(st) && raidOpts(st, p.id).length) st.wait = { k: 'fly', p: p.id, opts, raid: true };
          else if (opts.length) st.wait = { k: 'fly', p: p.id, opts };
          else emit('stay', { p: p.id });
          break;
        }
        case 'pot': {
          const amt = st.pot, d = { p: p.id, amt }, m = multFor(st, p.id);
          if (m > 1) { d.amt = amt * m; d.m = m; }
          st.pot = 0;
          p.cash += d.amt;
          credit(st, p.id, d.amt);
          emit('pot', d);
          progress(st, p.id, 'pot', emit);
          break;
        }
        case 'snow':
          if (duel(st) && st.final) finalFine(st, p, 'snow', emit);
          else { p.skip = 1; emit('snow', { p: p.id }); }
          break;
        default: emit('rest', { p: p.id, i });
      }
    },

    charge(st, op, emit) {
      const p = st.players[op.p];
      if (p.out) return;
      const tag = {};
      if (duel(st)) {
        scaleCharge(st, op);
        if (op.m) tag.m = op.m;
        if (op.x) tag.x = op.x;
        if (op.react === 'yes') tag.react = true;
      }
      if (op.why === 'toll' && p.shield > 0) {
        p.shield--;
        stat(st, p.id, 'blocks');
        emit('shield-use', Object.assign({ p: p.id, to: op.to, amt: op.amt, i: op.i }, tag));
        return;
      }
      if (p.cash >= op.amt) {
        p.cash -= op.amt;
        if (typeof op.to === 'number') { st.players[op.to].cash += op.amt; credit(st, op.to, op.amt); }
        else st.pot += op.amt;
        if (op.why === 'toll' && typeof op.to === 'number') { stat(st, op.to, 'tollsIn', op.amt); stat(st, p.id, 'tollsOut', op.amt); }
        emit('pay', Object.assign({ p: p.id, to: op.to, amt: op.amt, why: op.why, i: op.i }, tag));
        if (duel(st) && op.why === 'toll' && typeof op.to === 'number') {
          progress(st, op.to, 'toll', emit);
          const i = op.i;
          if (!st.over && !st.wait && SPACES[i].t === 'city' && st.owner[i] === op.to && st.level[i] < RULES.maxLv) {
            const cost = buyoutCost(st, i);
            if (p.cash >= cost) st.wait = { k: 'buyout', p: p.id, i, cost };
          }
        }
        return;
      }
      if (p.cash + liquid(st, p.id) < op.amt) { emit('due', Object.assign({ p: p.id, to: op.to, amt: op.amt, why: op.why, i: op.i }, tag)); bankrupt(st, p, op.to, emit); return; }
      st.queue.unshift(op); // retried once the player has raised the money
      st.wait = Object.assign({ k: 'raise', p: p.id, amt: op.amt, to: op.to, why: op.why, i: op.i }, tag);
    },

    casino(st, op, emit) {
      const p = st.players[op.p];
      if (!p.out && p.cash >= HILO.stake) st.wait = { k: 'bet', p: p.id };
    },

    after(st, op, emit) {
      const p = st.players[op.p];
      if (duel(st)) st.mult = 1; // the move is over (a doubles re-roll chooses again)
      if (!p.out && p.skip === 0 && st.dice[0] === st.dice[1] && st.rolls < RULES.maxRolls) {
        emit('again', { p: p.id });
        st.wait = rollWait(st, p, true);
        return;
      }
      st.queue.unshift({ op: 'next' });
    },

    next(st, op, emit) {
      const n = st.players.length;
      let i = st.cur, wrapped = false;
      do { i = (i + 1) % n; if (i === 0) wrapped = true; } while (st.players[i].out);
      if (wrapped && st.round >= (st.rounds || RULES.hardCap)) { finish(st, 'rounds', emit); return; }
      // the new turn's state first, so round-start bookkeeping never sees the last move's multiplier
      st.cur = i;
      if (duel(st)) st.mult = 1;
      if (wrapped) {
        st.round++;
        if (duel(st)) expireBounties(st, emit);
      }
      st.queue.unshift({ op: 'turn' });
    },
  };

  function run(st, emit) {
    let guard = 0;
    while (!st.wait && !st.over && st.queue.length) {
      if (++guard > 400) throw new Error('engine loop');
      const op = st.queue.shift();
      OPS[op.op](st, op, emit);
    }
  }

  function collector(st) {
    const ev = [];
    const emit = (t, d) => { ev.push(Object.assign({ t }, d, { s: snap(st) })); };
    return { ev, emit };
  }

  function begin(st) {
    const { ev, emit } = collector(st);
    run(st, emit);
    return ev;
  }

  // Strict shape check of a decision (online guests' actions go straight in here): anything malformed is ignored
  // and leaves the state untouched.
  const isInt = Number.isInteger;
  function validAction(st, w, a) {
    if (!a || typeof a !== 'object') return false;
    const yes = typeof a.yes === 'boolean';
    switch (w.k) {
      case 'roll': return a.type === 'roll' && (!duel(st) || a.m === undefined || (isInt(a.m) && w.mults.indexOf(a.m) >= 0));
      case 'buy': return a.type === 'buy' && yes;
      case 'up': return a.type === 'up' && yes;
      case 'bet': return a.type === 'bet' && yes;
      case 'buyout': return a.type === 'buyout' && yes;
      case 'react': return a.type === 'react' && yes;
      case 'fly': return (a.type === 'raid-call' && !!w.raid) || (a.type === 'fly' && (a.to === null || (isInt(a.to) && w.opts.indexOf(a.to) >= 0)));
      case 'pick': return a.type === 'pick' && (a.o === 0 || a.o === 1);
      case 'fun': return a.type === 'fun' && (a.g === 'wheel' || a.g === 'quiz' || a.g === 'hilo');
      case 'wheel': return a.type === 'spin';
      case 'quiz': return a.type === 'answer' && isInt(a.a) && a.a >= 0 && a.a <= 3;
      case 'hilo': return a.type === 'hilo' && (a.g === 'stop' || a.g === 'hi' || a.g === 'lo');
      case 'raid': return a.type === 'raid' && isInt(a.i) && w.opts.indexOf(a.i) >= 0;
      case 'raise': return a.type === 'sell' && isInt(a.i) && a.i >= 0 && a.i < N && st.owner[a.i] === w.p;
      default: return false;
    }
  }

  // Apply one player decision, then run until the next decision is needed.
  function act(st, a) {
    const { ev, emit } = collector(st);
    const w = st.wait;
    if (st.over || !w || !validAction(st, w, a)) return ev;
    const p = st.players[w.p];
    if (w.k === 'roll') {
      if (a.type !== 'roll') return ev;
      if (duel(st)) {
        let m = a.m, cost = DUEL.multCost[m];
        if (w.mults.indexOf(m) < 0 || cost == null || p.energy < cost) { m = 1; cost = 0; }
        p.energy -= cost;
        st.mult = m;
        if (m > 1) { stat(st, p.id, 'multRolls'); st.stats[p.id].maxMult = Math.max(st.stats[p.id].maxMult, m); }
        emit('mult', { p: p.id, m, cost });
      }
      st.dice = [die(), die()];
      st.rolls++;
      st.wait = null;
      emit('dice', { p: p.id, d: st.dice.slice() });
      if (duel(st)) {
        // only bounties that were on the board when the dice were thrown: a refill is not won by the same roll
        const onBoard = new Set(st.bounties);
        if (st.dice[0] === st.dice[1]) progress(st, p.id, 'double', emit, 1, false, onBoard);
        if (st.dice[0] + st.dice[1] >= 10) progress(st, p.id, 'big', emit, 1, false, onBoard);
        if (st.mult > 1) progress(st, p.id, 'mult', emit, 1, false, onBoard);
      }
      st.queue.unshift({ op: 'move', p: p.id, n: st.dice[0] + st.dice[1] }, { op: 'land', p: p.id }, { op: 'after', p: p.id });
    } else if (w.k === 'buy') {
      if (a.type !== 'buy') return ev;
      st.wait = null;
      const price = priceOf(w.i, st);
      if (a.yes && p.cash >= price) {
        p.cash -= price; st.owner[w.i] = p.id; emit('buy', { p: p.id, i: w.i, amt: price });
        progress(st, p.id, 'buy', emit);
        checkOwn(st, emit, p.id);
      } else emit('pass', { p: p.id, i: w.i });
    } else if (w.k === 'up') {
      if (a.type !== 'up') return ev;
      st.wait = null;
      if (a.yes && p.cash >= w.cost && st.level[w.i] < RULES.maxLv) { p.cash -= w.cost; st.level[w.i]++; emit('up', { p: p.id, i: w.i, amt: w.cost, lv: st.level[w.i], pass: !!w.pass }); progress(st, p.id, 'up', emit); }
      else emit(w.pass ? 'noup' : 'home', { p: p.id, i: w.i });
    } else if (w.k === 'fly') {
      if (a.type === 'raid-call' && w.raid) {
        st.wait = null;
        emit('raid-call', { p: p.id });
        startRaid(st, p, emit);
        run(st, emit);
        return ev;
      }
      if (a.type !== 'fly') return ev;
      st.wait = null;
      if (a.to != null && w.opts.indexOf(a.to) >= 0) st.queue.unshift({ op: 'jump', p: p.id, to: a.to, why: 'fly' }, { op: 'land', p: p.id });
      else emit('stay', { p: p.id });
    } else if (w.k === 'pick') {
      if (a.type !== 'pick' || (a.o !== 0 && a.o !== 1)) return ev;
      st.wait = null;
      const o = (w.deck === 'fate' ? FATE : CHANCE)[w.c].o[a.o];
      emit('pick', { p: p.id, deck: w.deck, c: w.c, o: a.o });
      effect(st, p, o, emit);
    } else if (w.k === 'fun') {
      if (a.type !== 'fun') return ev;
      if (a.g !== 'wheel' && a.g !== 'quiz' && a.g !== 'hilo') return ev;
      emit('fun', { p: p.id, g: a.g });
      if (a.g === 'wheel') st.wait = { k: 'wheel', p: p.id };
      else if (a.g === 'quiz') st.wait = quizWait(st, p);
      else st.wait = hiloWait(st, p, card(), 0, 0, 0);
      progress(st, p.id, 'game', emit);
    } else if (w.k === 'wheel') {
      if (a.type !== 'spin') return ev;
      st.wait = null;
      const wh = wheelOf(st), seg = Math.floor(rnd() * wh.length);
      emit('wheel', { p: p.id, seg });
      effect(st, p, wh[seg], emit);
    } else if (w.k === 'quiz') {
      if (a.type !== 'answer' || !(a.a >= 0 && a.a < 4)) return ev;
      st.wait = null;
      const ok = w.opts[a.a] === 0;
      emit('quiz', { p: p.id, q: w.q, opts: w.opts, a: a.a, ok });
      if (ok) gain(st, p, QUIZ_PRIZE, emit, 'quiz');
    } else if (w.k === 'bet') {
      if (a.type !== 'bet') return ev;
      st.wait = null;
      if (a.yes && p.cash >= HILO.stake) {
        p.cash -= HILO.stake;
        emit('stake', { p: p.id, amt: HILO.stake });
        st.wait = hiloWait(st, p, card(), HILO.stake, 0, HILO.stake);
      } else emit('nobet', { p: p.id });
    } else if (w.k === 'hilo') {
      if (a.type !== 'hilo' || (a.g !== 'stop' && a.g !== 'hi' && a.g !== 'lo')) return ev;
      st.wait = null;
      if (a.g === 'stop') {
        const paid = hiloPay(st, p, w.win, w.stake, emit);
        emit('cashout', { p: p.id, amt: paid, stake: w.stake });
      } else {
        let next = card();
        while (next === w.card) next = card(); // a tie is dealt again
        const ok = a.g === 'hi' ? next > w.card : next < w.card;
        const win = ok ? (w.win ? w.win * 2 : HILO.first) : 0, step = w.step + 1;
        const done = !ok || step >= HILO.steps;
        const he = { p: p.id, from: w.card, to: next, g: a.g, ok, win, step, stake: w.stake, done };
        if (duel(st)) {
          if (!done) he.pay = hiloPayout(st, p, win, w.stake);
          if (!ok && w.stake) { st.pot += w.stake; he.lost = w.stake; } // into the trip fund before the event, so its snapshot shows it
        }
        emit('hilo', he);
        if (!done) st.wait = hiloWait(st, p, next, win, step, w.stake);
        else if (ok) { const paid = hiloPay(st, p, win, w.stake, emit); emit('cashout', { p: p.id, amt: paid, stake: w.stake }); }
        else if (w.stake && !duel(st)) st.pot += w.stake; // a lost Vegas stake goes into the trip fund
      }
    } else if (w.k === 'buyout') {
      if (a.type !== 'buyout') return ev;
      st.wait = null;
      const from = st.owner[w.i];
      if (a.yes && p.cash >= w.cost && from >= 0 && from !== p.id) {
        const prem = w.cost - invested(st, w.i);
        p.cash -= w.cost;
        st.players[from].cash += w.cost;
        p.prem = (p.prem || 0) + prem;
        st.players[from].prem = (st.players[from].prem || 0) - prem;
        st.owner[w.i] = p.id;
        stat(st, p.id, 'buyouts');
        credit(st, from, w.cost);
        emit('buyout', { p: p.id, from, i: w.i, amt: w.cost });
        progress(st, p.id, 'buy', emit);
        checkOwn(st, emit, p.id);
      } else emit('nobuyout', { p: p.id, i: w.i });
    } else if (w.k === 'react') {
      st.wait = null;
      const op = st.queue.find((q) => q.op === 'charge' && q.react === 'ask');
      if (op && a.yes && p.energy >= DUEL.reactCost) {
        p.energy -= DUEL.reactCost;
        op.react = 'yes';
        op.amt = round5(op.amt * DUEL.reactFactor);
        stat(st, p.id, 'reacts');
        emit('react', { p: p.id, i: w.i, amt: op.amt });
      } else {
        if (op) op.react = 'no';
        emit('noreact', { p: p.id, i: w.i });
      }
    } else if (w.k === 'raid') {
      if (a.type !== 'raid' || w.opts.indexOf(a.i) < 0) return ev;
      st.wait = null;
      doRaid(st, p, a.i, emit);
    } else if (w.k === 'raise') {
      if (a.type !== 'sell' || st.owner[a.i] !== p.id) return ev;
      const v = sellValue(st, a.i);
      p.cash += v;
      if (st.level[a.i] > 0) { st.level[a.i]--; emit('sell', { p: p.id, i: a.i, amt: v, lv: st.level[a.i] }); }
      else { st.owner[a.i] = -1; emit('sell', { p: p.id, i: a.i, amt: v, lv: -1 }); }
      st.wait = null;
    }
    run(st, emit);
    return ev;
  }

  // ---- computer players
  function danger(st, pid) {
    let m = 0;
    for (let i = 0; i < N; i++) if (st.owner[i] >= 0 && st.owner[i] !== pid) m = Math.max(m, toll(st, i));
    return m;
  }
  const reserve = (st, p) => {
    if (st.mode !== 'duel') return Math.round(Math.max(80, Math.min(500, danger(st, p.id))) * p.risk);
    // duel: the worst single toll we could meet soon, final phase and 加价 included (the opponent's tolls are typical, not certain)
    const fin = st.round + 2 >= st.finalFrom ? DUEL.finalToll : 1;
    const d = danger(st, p.id) * fin * (oppOf(st, p.id).energy >= DUEL.reactCost ? DUEL.reactFactor : 1);
    return Math.round(Math.max(80, Math.min(AI_DUEL.reserveCap, d * AI_DUEL.reserve)) * p.risk);
  };

  // ---- read-only helpers for the UI (work on a state or a snapshot; no randomness)
  // A player as seen in a state or a snapshot.
  function pv(s, pid) {
    if (s.players) { const p = s.players[pid]; return { id: pid, cash: p.cash, pos: p.pos, shield: p.shield, energy: p.energy || 0, skip: p.skip, out: p.out, cb: p.cb }; }
    return { id: pid, cash: s.cash[pid], pos: s.pos[pid], shield: s.shield[pid], energy: s.energy ? s.energy[pid] : 0, skip: s.skip[pid], out: s.out[pid] };
  }
  const worthOf = (s, pid) => (s.players ? worth(s, pid) : s.cash[pid] + s.owner.reduce((a, o, i) => a + (o === pid ? invested(s, i) : 0), 0));
  // Is pid's next lap a comeback lap? (a state knows it for the player on turn; otherwise the rule is applied)
  function cbFor(s, pid) {
    if (s.mode !== 'duel') return false;
    if (s.players && s.cur === pid && typeof s.players[pid].cb === 'boolean') return s.players[pid].cb;
    if (s.round < Math.ceil(DUEL.comebackFrom * s.rounds)) return false;
    const a = worthOf(s, pid) + (s.players ? s.players[pid].prem || 0 : 0), b = worthOf(s, 1 - pid) + (s.players ? s.players[1 - pid].prem || 0 : 0);
    return a < DUEL.comeback * b && b - a >= DUEL.comebackGap;
  }
  // The player's next roll: the 11 reachable stops and, per multiplier of the phase, the expected and extreme cash.
  function forecast(s, pid) {
    const p = pv(s, pid), isDuel = s.mode === 'duel', fin = isDuel && !!s.final, cb = cbFor(s, pid);
    const stops = [], parts = [];
    for (let sum = 2; sum <= 12; sum++) {
      const to = (p.pos + sum) % N, lap = p.pos + sum >= N, sp = SPACES[to];
      let mp = 0, fp = 0, kind = 'other', react = false, tollX1 = 0;
      if (sp.t === 'city' || sp.t === 'park') {
        const o = s.owner[to];
        if (o < 0) kind = 'buy';
        else if (o === pid) kind = 'own';
        else {
          kind = 'toll';
          if (!p.shield) { tollX1 = fin ? finalTollOf(toll(s, to)) : toll(s, to); mp -= tollX1; }
          react = isDuel && sp.t === 'city' && !p.shield && (s.players ? s.players[o].energy : s.energy[o]) >= DUEL.reactCost;
        }
      } else if (sp.t === 'chance' || sp.t === 'fate') kind = 'card';
      else if (sp.t === 'fun') kind = 'fun';
      else if (sp.t === 'gas') { kind = 'gas'; mp -= RULES.gas; }
      else if (sp.t === 'fly') kind = 'fly';
      else if (sp.t === 'pot') { kind = 'pot'; mp += s.pot; }
      else if (sp.t === 'snow') { kind = 'snow'; if (fin) fp -= DUEL.finalSnowFine; }
      if (lap) { mp += (isDuel ? DUEL.lap : RULES.lap) * (fin ? DUEL.finalLap : 1); if (cb) fp += s.comebackLap; }
      const bc = isDuel ? bountyCash(s, p, sum, to, lap) : 0;
      mp += bc;
      if (kind !== 'toll' && kind !== 'pot') {
        if (bc > 0) kind = 'bounty';
        else if (lap && (kind === 'own' || kind === 'other')) kind = 'lap';
      }
      const stop = { i: to, p: DICE[sum], kind, amt: mp + fp, mp, fp };
      if (lap) stop.lap = true;
      stops.push(stop);
      parts.push({ mp, fp, tollX1: react ? tollX1 : 0 });
    }
    const ms = isDuel ? (fin ? DUEL.multsFinal : DUEL.mults) : [1];
    // 加价 stops: the value per multiplier if the owner raises the toll (×reactFactor, rounded to $5 like the engine)
    parts.forEach((x, k) => {
      if (!x.tollX1) return;
      stops[k].react = true;
      stops[k].reactByMult = {};
      for (const m of ms) stops[k].reactByMult[m] = m * x.mp + x.fp - (round5(m * x.tollX1 * DUEL.reactFactor) - m * x.tollX1);
    });
    const byMult = {};
    for (const m of ms) {
      let ev = 0, safe = 0, best = -Infinity, worst = Infinity, bestI = -1, worstI = -1, worstReact = Infinity, worstReactI = -1;
      parts.forEach((x, k) => {
        const v = m * x.mp + x.fp, vr = x.tollX1 ? stops[k].reactByMult[m] : v;
        ev += stops[k].p * v;
        if (v >= 0) safe += stops[k].p;
        if (v > best) { best = v; bestI = stops[k].i; }
        if (v < worst) { worst = v; worstI = stops[k].i; }
        if (vr < worstReact) { worstReact = vr; worstReactI = stops[k].i; }
      });
      byMult[m] = { ev: Math.round(ev), best, worst, safe: Math.round(safe * 1000) / 1000, bestI, worstI, worstReact, worstReactI };
    }
    return { stops, byMult };
  }
  // Cities that would win pid the duel by monopoly if pid owned them.
  function matchPoint(s, pid) {
    if (s.mode !== 'duel') return [];
    const t = { owner: s.owner.slice() }, out = [];
    for (let i = 0; i < N; i++) {
      if (SPACES[i].t !== 'city' || t.owner[i] === pid) continue;
      const o0 = t.owner[i];
      t.owner[i] = pid;
      if (completeRegions(t, pid) >= DUEL.monopoly) out.push(i);
      t.owner[i] = o0;
    }
    return out;
  }
  // Is pid's next roll its last of the game? (a doubles re-roll belongs to the same, last turn)
  function lastRoll(s, pid) {
    if (!s.rounds || s.round < s.rounds) return false;
    const p = pv(s, pid);
    if (p.out) return false;
    if (s.cur === pid) return true;
    return pid > s.cur && !p.skip; // still to move this round
  }

  // ---- duel AI
  const DICE = [0, 0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1].map((k) => k / 36); // P(sum)
  const VISIT = 0.038;                // chance a given stop is landed on in one turn: 1/30 × ~1.14 rolls
  const AI_DUEL = { energy: 22, risk: 1, chance: 45, fate: -5, fun: 55, vegas: 10, buyout: 4, raidFly: 4, reserve: 1, reserveCap: 500, lastRoll: true, react: 1, raidMargin: 1.3 };
  const turnsLeft = (st) => Math.max(0, st.rounds - st.round) + 1; // own turns left, this one included

  // Cash the mover can expect from landing on i, before the multiplier, in relative terms:
  // money taken from the bank counts once, money moved between the two players counts twice.
  function stopValue(st, p, i, shield) {
    const s = SPACES[i];
    switch (s.t) {
      case 'city': case 'park': {
        const o = st.owner[i];
        let v = i === VEGAS ? AI_DUEL.vegas : 0;
        if (o >= 0 && o !== p.id && !shield) {
          let t = st.final ? finalTollOf(toll(st, i)) : toll(st, i);
          // an owner with the energy will likely 加价
          if (s.t === 'city' && st.players[o].energy >= DUEL.reactCost) t = round5(t * DUEL.reactFactor);
          v -= 2 * t;
        }
        return v;
      }
      case 'chance': return AI_DUEL.chance;
      case 'fate': return AI_DUEL.fate;
      case 'fun': return AI_DUEL.fun;
      case 'gas': return -RULES.gas;
      case 'pot': return st.pot;
      default: return 0;
    }
  }
  // The multiplied part of a lap (the comeback part is added unmultiplied, see rollOutlook).
  function lapValue(st, p) {
    return DUEL.lap * (st.final ? DUEL.finalLap : 1);
  }
  // The expected relative cash of this roll, and what the worst stop would cost at multiplier 1.
  // Bounty cash this roll would complete (only the cash part is multiplied).
  function bountyCash(st, p, sum, to, lap) {
    let v = 0;
    const t = SPACES[to].t;
    for (const B of st.bounties) {
      if (B.need - B.have[p.id] !== 1 || !B.prize.cash) continue;
      const hit = (B.id === 'lap' && lap) || (B.id === 'big' && sum >= 10) || (B.id === 'park' && t === 'park')
        || (B.id === 'pot' && t === 'pot') || (B.id === 'card' && (t === 'chance' || t === 'fate')) || (B.id === 'game' && t === 'fun')
        || (B.id === 'buy' && ownable(to) && st.owner[to] < 0 && p.cash >= priceOf(to, st));
      if (hit) v += DUEL.bountyMult ? B.prize.cash : 0;
    }
    return v;
  }
  function rollOutlook(st, p) {
    let ev = 0, ev2 = 0, worst = 0;
    const outs = [];
    for (let sum = 2; sum <= 12; sum++) {
      const to = (p.pos + sum) % N, lap = p.pos + sum >= N;
      let v = stopValue(st, p, to, p.shield > 0) + bountyCash(st, p, sum, to, lap);
      if (lap) v += lapValue(st, p);
      const f = lap && p.cb ? st.comebackLap : 0; // not multiplied
      ev += DICE[sum] * v;
      ev2 += DICE[sum] * v * v;
      worst = Math.min(worst, v / 2); // as cash out of the pocket
      outs.push({ pr: DICE[sum], v, f, out: Math.max(0, -v / 2) });
    }
    return { ev, worst, outs, sd: Math.sqrt(Math.max(0, ev2 - ev * ev)) };
  }
  // Turns the opponent still gets after this move (seat 0 moves first in a round; a pending skip costs one).
  const oppTurns = (st, p) => Math.max(0, st.rounds - st.round + (p.id === 0 ? 1 : 0) - oppOf(st, p.id).skip);
  // The opponent's last reply, as it will see it: for a lead L of ours, the chance it can still overtake us
  // with its best multiplier (it gets its turn energy and, if behind enough, the comeback bonus).
  function replyModel(st, p) {
    const o = oppOf(st, p.id), cb0 = o.cb;
    o.cb = comebackNow(st, o, p);
    const outs = rollOutlook(st, o).outs;
    o.cb = cb0;
    const e = Math.min(DUEL.energyMax, o.energy + DUEL.energyTurn + (o.cb ? DUEL.comebackEnergy : 0));
    const can = o.cash + liquid(st, o.id);
    const ms = (st.round + (p.id === 0 ? 0 : 1) >= st.finalFrom ? DUEL.multsFinal : DUEL.mults).filter((m) => DUEL.multCost[m] <= e);
    return (L) => {
      let worst = 0;
      for (const m of ms) {
        let pw = 0;
        for (const x of outs) if (m * x.out <= can && m * x.v + x.f - L > 0) pw += x.pr;
        worst = Math.max(worst, pw);
      }
      return worst;
    };
  }
  // The last roll of our game: choose the multiplier by the chance of finishing ahead, not by money.
  function lastRollMult(st, p, w, outs) {
    const o = oppOf(st, p.id), lead = worth(st, p.id) - worth(st, o.id), can = p.cash + liquid(st, p.id);
    const reply = oppTurns(st, p) > 0 ? replyModel(st, p) : null;
    let best = 1, bp = -1, top = 1;
    for (const m of w.mults) {
      if (DUEL.multCost[m] > p.energy) continue;
      if (outs.every((x) => m * x.out <= can)) top = m;
      let pw = 0;
      for (const x of outs) {
        if (m * x.out > can) continue; // bust
        const L = lead + m * x.v + x.f;
        pw += x.pr * (reply ? 1 - reply(L) : L > 0 ? 1 : 0);
      }
      // a bigger multiplier only when it really raises the odds (it also raises the risk of going bust)
      if (pw > bp + 1e-9) { bp = pw; best = m; }
    }
    // behind with no winning outcome in the model: a loss is a loss, swing as hard as we can without a modelled
    // bankruptcy (going bust loses just the same, and ends the game early for nothing)
    if (bp <= 1e-9 && lead < 0) return top;
    return best;
  }
  function aiMult(st, p, w) {
    const o = oppOf(st, p.id), { ev, worst, sd, outs } = rollOutlook(st, p);
    const t = turnsLeft(st), lead = worth(st, p.id) - worth(st, o.id);
    if (t <= 1 && AI_DUEL.lastRoll) return lastRollMult(st, p, w, outs);
    // energy is worth less late in the game and nothing once it would overflow
    // the fuller the tank, the cheaper a unit of energy
    let lam = AI_DUEL.energy * Math.min(1, (t - 1) / 3) * Math.max(0.2, Math.min(1, (1.3 * (DUEL.energyMax - p.energy)) / DUEL.energyMax));
    if (lead < -400) lam *= 0.8; // behind: gamble more
    // mean-variance: risk tolerance grows with what we can pay, more when behind, less when well ahead
    let tol = Math.max(250, p.cash + liquid(st, p.id) * 0.5) * AI_DUEL.risk;
    if (lead < -300) tol *= 1.6; else if (lead > 1000) tol *= 0.6;
    if (t <= 2 && lead < 0) tol *= 3; // last chance: swing for it
    const bountyMult = st.bounties.some((B) => B.id === 'mult');
    let best = 1, bs = 0;
    for (const m of w.mults) {
      const cost = DUEL.multCost[m];
      if (m === 1 || p.energy < cost) continue;
      // energy that would overflow at the next turn anyway costs nothing
      const overflow = Math.max(0, p.energy + DUEL.energyTurn - DUEL.energyMax);
      const pay = Math.max(0, cost - Math.min(cost, overflow) - (bountyMult ? BOUNTIES.mult.prize.energy : 0));
      let sc = (m - 1) * ev - ((m * m - 1) * sd * sd) / (2 * tol) - lam * pay;
      if (-worst * m > p.cash + liquid(st, p.id) * 0.6) sc -= 4000;   // could go bust
      else if (-worst * m > p.cash) sc -= 150;                           // would have to sell
      if (sc > bs) { bs = sc; best = m; }
    }
    return best;
  }
  // How much it hurts the owner (relative worth over the rest of the game) to lose one level / the deed of i.
  function raidValue(st, p, i) {
    const oid = st.owner[i], t = turnsLeft(st);
    const before = owned(st, oid).reduce((a, j) => a + toll(st, j), 0);
    const lv = st.level[i], o0 = st.owner[i];
    if (lv > 0) st.level[i]--; else st.owner[i] = -1;
    const after = owned(st, oid).reduce((a, j) => a + toll(st, j), 0);
    st.level[i] = lv; st.owner[i] = o0;
    const lost = lv > 0 ? upCost(i, st) : priceOf(i, st);
    return lost + (before - after) * VISIT * t * 2 * (st.final ? 2 : 1) + (lv === 0 ? 40 : 0);
  }
  function aiRaid(st, p, opts) {
    let best = opts[0], bs = -Infinity;
    for (const i of opts) {
      const v = raidValue(st, p, i);
      if (v > bs) { bs = v; best = i; }
    }
    return { i: best, v: bs };
  }
  function completeRegions(st, pid) {
    return Object.keys(REGIONS).filter((g) => countRegion(st, pid, g) === regionSize(g)).length;
  }
  // Would owning i win the duel on the spot (a 3rd complete region)?
  function winsByOwning(st, p, i) {
    if (!duel(st) || SPACES[i].t !== 'city') return false;
    const o0 = st.owner[i];
    st.owner[i] = p.id;
    const win = completeRegions(st, p.id) >= DUEL.monopoly;
    st.owner[i] = o0;
    return win;
  }
  // 加价: the extra toll moves the gap twice (it leaves them and comes to us); weigh it against the energy.
  function aiReact(st, p, w) {
    const t = turnsLeft(st) + (p.id === st.cur ? 0 : 1);
    const lam = AI_DUEL.energy * Math.min(1, (t - 1) / 3) * Math.max(0.2, Math.min(1, (1.3 * (DUEL.energyMax - p.energy)) / DUEL.energyMax));
    const extra = round5(w.amt * DUEL.reactFactor) - w.amt;
    return 2 * extra * AI_DUEL.react > lam * DUEL.reactCost + 20;
  }
  function aiBuyout(st, p, w) {
    const i = w.i, s = SPACES[i], from = st.owner[i], t = turnsLeft(st);
    st.owner[i] = p.id;
    const mono = completeRegions(st, p.id) >= DUEL.monopoly;
    const mine = toll(st, i), completes = countRegion(st, p.id, s.g) === regionSize(s.g);
    st.owner[i] = from;
    if (mono) return true;
    const theirs = toll(st, i), breaks = countRegion(st, from, s.g) === regionSize(s.g);
    const left = p.cash - w.cost;
    if (left < reserve(st, p) * 0.5) return false;
    // a deed earns only while the opponent still has turns to land on it; with none left a buyout is a pure loss
    const ot = oppTurns(st, p);
    if (ot <= 0) return false;
    const fin = st.final ? 2 : 1, horizon = Math.min(1, ot / 3);
    let gainV = VISIT * (mine * ot + theirs * Math.max(0, t - 1)) * fin * 2 * AI_DUEL.buyout;
    if (completes) gainV += 250 * horizon;
    if (breaks) gainV += (completeRegions(st, from) >= DUEL.monopoly - 1 ? 1500 : 200) * horizon;
    // relative worth: we swap cash for a deed worth less than we pay
    return gainV > 2 * (DUEL.buyout - 1) * invested(st, i) + 40;
  }

  function ai(st) {
    const w = st.wait;
    if (!w) return null;
    const p = st.players[w.p];
    if (w.k === 'roll') return duel(st) ? { type: 'roll', m: aiMult(st, p, w) } : { type: 'roll' };
    if (w.k === 'buyout') return { type: 'buyout', yes: aiBuyout(st, p, w) };
    if (w.k === 'raid') return { type: 'raid', i: aiRaid(st, p, w.opts).i };
    if (w.k === 'react') return { type: 'react', yes: aiReact(st, p, w) };
    if (w.k === 'buy') {
      const s = SPACES[w.i], left = p.cash - priceOf(w.i, st), res = reserve(st, p);
      const k = s.t === 'park' ? countParks(st, p.id) : countRegion(st, p.id, s.g);
      if (winsByOwning(st, p, w.i) || winsByOwning(st, oppOf(st, p.id), w.i)) return { type: 'buy', yes: true };
      return { type: 'buy', yes: left >= res || (k >= 1 && left >= res * 0.4) };
    }
    if (w.k === 'up') return { type: 'up', yes: p.cash - w.cost >= reserve(st, p) * RULES.aiUp };
    if (w.k === 'fly') {
      const res = reserve(st, p);
      const win = w.opts.find((i) => st.owner[i] < 0 && p.cash >= priceOf(i, st) && winsByOwning(st, p, i));
      if (win !== undefined) return { type: 'fly', to: win };
      // a city that would give the opponent its 3rd complete region: take it first
      const block = duel(st) && w.opts.find((i) => st.owner[i] < 0 && p.cash >= priceOf(i, st) && winsByOwning(st, oppOf(st, p.id), i));
      if (block !== undefined && block !== false) return { type: 'fly', to: block };
      let best = null, bs = 0;
      for (const i of w.opts) {
        const s = SPACES[i];
        let sc = 0;
        if (st.owner[i] < 0) {
          if (p.cash - priceOf(i, st) < res * 0.5) continue;
          const k = s.t === 'park' ? countParks(st, p.id) : countRegion(st, p.id, s.g);
          sc = s.p * 0.3 + k * 120 + 10;
        } else if (s.t === 'city' && st.level[i] < RULES.maxLv) {
          if (p.cash - upCost(i, st) < res) continue;
          const k = countRegion(st, p.id, s.g);
          sc = cityToll(s.p, st.level[i] + 1, k, st) - cityToll(s.p, st.level[i], k, st) + 20;
        } else continue;
        if (sc > bs) { bs = sc; best = i; }
      }
      if (w.raid) {
        const opts = raidOpts(st, p.id), o = oppOf(st, p.id);
        let rv;
        if (!opts.length) rv = DUEL.raidMiss * multFor(st, p.id);
        else if (o.shield > 0) rv = 60;
        else rv = aiRaid(st, p, opts).v * AI_DUEL.raidFly;
        // only when the raid is clearly better than the flight
        if (rv > bs * AI_DUEL.raidMargin + 40) return { type: 'raid-call' };
      }
      return { type: 'fly', to: best };
    }
    if (w.k === 'pick') {
      const o = (w.deck === 'fate' ? FATE : CHANCE)[w.c].o;
      const val = (e) => (e.k === 'gain' ? e.a : e.k === 'shield' ? 90 : e.k === 'move' ? 40 : e.k === 'gamble' ? (p.cash > 600 ? 70 : -20) * p.risk : 0);
      return { type: 'pick', o: val(o[1]) + (rnd() - 0.5) * 40 > val(o[0]) ? 1 : 0 };
    }
    if (w.k === 'fun') { const r = rnd(); return { type: 'fun', g: r < 0.4 ? 'wheel' : r < 0.75 ? 'quiz' : 'hilo' }; }
    if (w.k === 'wheel') return { type: 'spin' };
    if (w.k === 'quiz') return { type: 'answer', a: rnd() < 0.65 ? w.opts.indexOf(0) : Math.floor(rnd() * 4) };
    if (w.k === 'bet') return { type: 'bet', yes: p.cash >= 450 && rnd() < 0.55 };
    if (w.k === 'hilo') {
      const edge = Math.abs(w.card - 7);
      if (w.step > 0 && (edge < 3 || w.step >= 2)) return { type: 'hilo', g: 'stop' };
      return { type: 'hilo', g: w.card <= 7 ? 'hi' : 'lo' };
    }
    if (w.k === 'raise') {
      let best = -1, bs = Infinity;
      for (const i of owned(st, p.id)) {
        const s = SPACES[i], before = toll(st, i);
        const after = st.level[i] > 0 ? cityToll(s.p, st.level[i] - 1, countRegion(st, p.id, s.g), st) : 0;
        const loss = (before - after) / sellValue(st, i);
        if (loss < bs) { bs = loss; best = i; }
      }
      return { type: 'sell', i: best };
    }
    return null;
  }

  return {
    N, RULES, LEVELS, REGIONS, SPACES, CHANCE, FATE, WHEEL, QUIZ, QUIZ_PRIZE, HILO, VEGAS, FUN, cellPos, ownable, newGame, begin, act, ai, snap,
    toll, cityToll, upCost, invested, sellValue, owned, liquid, worth, countRegion, countParks, regionSize, setRandom,
    parkFee, finalRounds, deckSize, priceOf, forecast, matchPoint, lastRoll, DUEL, BOUNTIES, WHEEL_DUEL, wheelOf, buyoutCost, raidOpts, AI_DUEL, rollOutlook,
  };
})();
if (typeof module !== 'undefined') module.exports = ZB;

