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

  const ownable = (i) => SPACES[i].t === 'city' || SPACES[i].t === 'park';

  function newGame(cfg) {
    const players = cfg.players.map((p, i) => ({
      id: i, name: p.name, ai: !!p.ai, cash: RULES.startCash + i * RULES.seatBonus, pos: 0, skip: 0,
      out: false, outAt: 0, laps: 0, risk: p.ai ? 0.75 + rnd() * 0.6 : 1, shield: 0,
    }));
    return {
      v: 2, players,
      owner: new Array(N).fill(-1), level: new Array(N).fill(0),
      pot: RULES.potSeed,
      decks: { chance: { list: shuffle(CHANCE.map((_, i) => i)), pos: 0 }, fate: { list: shuffle(FATE.map((_, i) => i)), pos: 0 }, quiz: { list: shuffle(QUIZ.map((_, i) => i)), pos: 0 } },
      cur: 0, round: 1, rounds: cfg.rounds || 0, rolls: 0, dice: [0, 0],
      queue: [{ op: 'turn' }], wait: null, over: null, tick: 0,
    };
  }

  const snap = (st) => ({
    cash: st.players.map((p) => p.cash), pos: st.players.map((p) => p.pos),
    skip: st.players.map((p) => p.skip), out: st.players.map((p) => p.out), shield: st.players.map((p) => p.shield),
    owner: st.owner.slice(), level: st.level.slice(), pot: st.pot, cur: st.cur, round: st.round,
  });

  // ---- money maths
  const round5 = (x) => Math.max(5, Math.round(x / 5) * 5);
  const countRegion = (st, pid, g) => SPACES.reduce((k, s, i) => k + (s.t === 'city' && s.g === g && st.owner[i] === pid ? 1 : 0), 0);
  const countParks = (st, pid) => SPACES.reduce((k, s, i) => k + (s.t === 'park' && st.owner[i] === pid ? 1 : 0), 0);
  const regionSize = (g) => SPACES.filter((s) => s.t === 'city' && s.g === g).length;
  const cityToll = (price, lv, k) => round5(price * RULES.rate[lv] * (1 + RULES.regionStep * (Math.max(1, k) - 1)));
  const upCost = (i) => Math.round((SPACES[i].p * RULES.upRate) / 10) * 10;
  const invested = (st, i) => SPACES[i].p + st.level[i] * upCost(i);
  function toll(st, i) {
    const s = SPACES[i], o = st.owner[i];
    if (o < 0) return 0;
    if (s.t === 'park') return RULES.park[countParks(st, o) - 1];
    return cityToll(s.p, st.level[i], countRegion(st, o, s.g));
  }
  // Selling goes one step at a time: a level first, the deed last.
  const sellValue = (st, i) => Math.round((st.level[i] > 0 ? upCost(i) : SPACES[i].p) * RULES.sell);
  const owned = (st, pid) => st.owner.reduce((a, o, i) => (o === pid ? a.concat(i) : a), []);
  const liquid = (st, pid) => owned(st, pid).reduce((a, i) => a + Math.round(invested(st, i) * RULES.sell), 0);
  const worth = (st, pid) => st.players[pid].cash + owned(st, pid).reduce((a, i) => a + invested(st, i), 0);

  // ---- engine
  function finish(st, why, emit) {
    const rank = st.players
      .map((p) => ({ p: p.id, worth: p.out ? 0 : worth(st, p.id), out: p.out, outAt: p.outAt }))
      .sort((a, b) => (a.out - b.out) || (a.out ? b.outAt - a.outAt : b.worth - a.worth));
    st.over = { why, rank };
    st.wait = null;
    st.queue = [];
    emit('over', { why, rank });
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
  const gain = (p, amt, emit, why) => { p.cash += amt; emit('gain', { p: p.id, amt, why }); };

  // Apply one effect (from a card, a choice or the wheel). Anything that moves money through a player who may be
  // short goes through the queue, so it can stop for selling.
  function effect(st, p, c, emit) {
    const others = st.players.filter((q) => !q.out && q.id !== p.id);
    const q = [];
    switch (c.k) {
      case 'gain': gain(p, c.a, emit); break;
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
        if (n) gain(p, c.a * n, emit); else emit('note', { p: p.id, x: 'nobonus' });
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
      case 'stuck': p.skip = 1; emit('stuck', { p: p.id }); break;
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
        if (best === undefined) gain(p, 50, emit, 'noup');
        else { st.level[best]++; emit('up', { p: p.id, i: best, amt: 0, lv: st.level[best], free: true }); }
        break;
      }
      case 'shield': p.shield++; emit('shield', { p: p.id, n: p.shield }); break;
      case 'halfpot': {
        const amt = Math.floor(st.pot / 2 / 5) * 5;
        st.pot -= amt;
        if (amt) gain(p, amt, emit, 'pot'); else emit('note', { p: p.id, x: 'nopot' });
        break;
      }
      case 'gamble': {
        const d = die(), ok = d >= c.need;
        emit('gamble', { p: p.id, d, ok, amt: ok ? c.a : c.lose });
        if (ok) gain(p, c.a, emit); else q.push({ op: 'charge', p: p.id, amt: c.lose, to: 'pot', why: 'bet' });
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
    effect(st, p, Object.assign({ deck: name, ci }, c), emit);
  }

  function quizWait(st, p) {
    const qi = draw(st, 'quiz');
    return { k: 'quiz', p: p.id, q: qi, opts: shuffle([0, 1, 2, 3]) };
  }
  // a playing card's value, 1 (ace) to 13 (king)
  const card = () => 1 + Math.floor(rnd() * 13);

  const OPS = {
    turn(st, op, emit) {
      const p = st.players[st.cur];
      st.rolls = 0;
      emit('turn', { p: p.id });
      if (p.skip > 0) {
        p.skip--;
        emit('skip', { p: p.id });
        st.queue.unshift({ op: 'next' });
        return;
      }
      st.wait = { k: 'roll', p: p.id };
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
      if (lap) { p.cash += RULES.lap; p.laps++; emit('lap', { p: p.id, amt: RULES.lap }); }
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
      const p = st.players[op.p], i = op.i, c = upCost(i);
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
          if (o < 0) {
            if (p.cash >= s.p) st.wait = { k: 'buy', p: p.id, i };
            else emit('poor', { p: p.id, i });
          } else if (o === p.id) {
            const c = upCost(i);
            if (s.t === 'city' && st.level[i] < RULES.maxLv && p.cash >= c) st.wait = { k: 'up', p: p.id, i, cost: c };
            else emit('home', { p: p.id, i });
          } else {
            st.queue.unshift({ op: 'charge', p: p.id, amt: toll(st, i), to: o, why: 'toll', i });
          }
          break;
        }
        case 'chance': drawCard(st, p, 'chance', emit); break;
        case 'fate': drawCard(st, p, 'fate', emit); break;
        case 'fun': st.wait = { k: 'fun', p: p.id }; break;
        case 'gas': st.queue.unshift({ op: 'charge', p: p.id, amt: RULES.gas, to: 'pot', why: 'gas', i }); break;
        case 'fly': {
          const opts = SPACES.map((_, j) => j).filter((j) => ownable(j) && (st.owner[j] < 0 || st.owner[j] === p.id));
          if (opts.length) st.wait = { k: 'fly', p: p.id, opts };
          else emit('stay', { p: p.id });
          break;
        }
        case 'pot': {
          const amt = st.pot;
          st.pot = 0;
          p.cash += amt;
          emit('pot', { p: p.id, amt });
          break;
        }
        case 'snow': p.skip = 1; emit('snow', { p: p.id }); break;
        default: emit('rest', { p: p.id, i });
      }
    },

    charge(st, op, emit) {
      const p = st.players[op.p];
      if (p.out) return;
      if (op.why === 'toll' && p.shield > 0) {
        p.shield--;
        emit('shield-use', { p: p.id, to: op.to, amt: op.amt, i: op.i });
        return;
      }
      if (p.cash >= op.amt) {
        p.cash -= op.amt;
        if (typeof op.to === 'number') st.players[op.to].cash += op.amt;
        else st.pot += op.amt;
        emit('pay', { p: p.id, to: op.to, amt: op.amt, why: op.why, i: op.i });
        return;
      }
      if (p.cash + liquid(st, p.id) < op.amt) { emit('due', { p: p.id, to: op.to, amt: op.amt, why: op.why, i: op.i }); bankrupt(st, p, op.to, emit); return; }
      st.queue.unshift(op); // retried once the player has raised the money
      st.wait = { k: 'raise', p: p.id, amt: op.amt, to: op.to, why: op.why, i: op.i };
    },

    casino(st, op, emit) {
      const p = st.players[op.p];
      if (!p.out && p.cash >= HILO.stake) st.wait = { k: 'bet', p: p.id };
    },

    after(st, op, emit) {
      const p = st.players[op.p];
      if (!p.out && p.skip === 0 && st.dice[0] === st.dice[1] && st.rolls < RULES.maxRolls) {
        emit('again', { p: p.id });
        st.wait = { k: 'roll', p: p.id, again: true };
        return;
      }
      st.queue.unshift({ op: 'next' });
    },

    next(st, op, emit) {
      const n = st.players.length;
      let i = st.cur, wrapped = false;
      do { i = (i + 1) % n; if (i === 0) wrapped = true; } while (st.players[i].out);
      if (wrapped) {
        if (st.round >= (st.rounds || RULES.hardCap)) { finish(st, 'rounds', emit); return; }
        st.round++;
      }
      st.cur = i;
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

  // Apply one player decision, then run until the next decision is needed.
  function act(st, a) {
    const { ev, emit } = collector(st);
    const w = st.wait;
    if (st.over || !w || !a) return ev;
    const p = st.players[w.p];
    if (w.k === 'roll') {
      if (a.type !== 'roll') return ev;
      st.dice = [die(), die()];
      st.rolls++;
      st.wait = null;
      emit('dice', { p: p.id, d: st.dice.slice() });
      st.queue.unshift({ op: 'move', p: p.id, n: st.dice[0] + st.dice[1] }, { op: 'land', p: p.id }, { op: 'after', p: p.id });
    } else if (w.k === 'buy') {
      if (a.type !== 'buy') return ev;
      st.wait = null;
      const price = SPACES[w.i].p;
      if (a.yes && p.cash >= price) { p.cash -= price; st.owner[w.i] = p.id; emit('buy', { p: p.id, i: w.i, amt: price }); }
      else emit('pass', { p: p.id, i: w.i });
    } else if (w.k === 'up') {
      if (a.type !== 'up') return ev;
      st.wait = null;
      if (a.yes && p.cash >= w.cost && st.level[w.i] < RULES.maxLv) { p.cash -= w.cost; st.level[w.i]++; emit('up', { p: p.id, i: w.i, amt: w.cost, lv: st.level[w.i], pass: !!w.pass }); }
      else emit(w.pass ? 'noup' : 'home', { p: p.id, i: w.i });
    } else if (w.k === 'fly') {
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
      emit('fun', { p: p.id, g: a.g });
      if (a.g === 'wheel') st.wait = { k: 'wheel', p: p.id };
      else if (a.g === 'quiz') st.wait = quizWait(st, p);
      else if (a.g === 'hilo') st.wait = { k: 'hilo', p: p.id, card: card(), win: 0, step: 0, stake: 0 };
      else return ev;
    } else if (w.k === 'wheel') {
      if (a.type !== 'spin') return ev;
      st.wait = null;
      const seg = Math.floor(rnd() * WHEEL.length);
      emit('wheel', { p: p.id, seg });
      effect(st, p, WHEEL[seg], emit);
    } else if (w.k === 'quiz') {
      if (a.type !== 'answer' || !(a.a >= 0 && a.a < 4)) return ev;
      st.wait = null;
      const ok = w.opts[a.a] === 0;
      emit('quiz', { p: p.id, q: w.q, opts: w.opts, a: a.a, ok });
      if (ok) gain(p, QUIZ_PRIZE, emit, 'quiz');
    } else if (w.k === 'bet') {
      if (a.type !== 'bet') return ev;
      st.wait = null;
      if (a.yes && p.cash >= HILO.stake) {
        p.cash -= HILO.stake;
        emit('stake', { p: p.id, amt: HILO.stake });
        st.wait = { k: 'hilo', p: p.id, card: card(), win: HILO.stake, step: 0, stake: HILO.stake };
      } else emit('nobet', { p: p.id });
    } else if (w.k === 'hilo') {
      if (a.type !== 'hilo') return ev;
      st.wait = null;
      if (a.g === 'stop') {
        if (w.win > 0) gain(p, w.win, emit, 'hilo');
        emit('cashout', { p: p.id, amt: w.win, stake: w.stake });
      } else if (a.g === 'hi' || a.g === 'lo') {
        let next = card();
        while (next === w.card) next = card(); // a tie is dealt again
        const ok = a.g === 'hi' ? next > w.card : next < w.card;
        const win = ok ? (w.win ? w.win * 2 : HILO.first) : 0, step = w.step + 1;
        const done = !ok || step >= HILO.steps;
        emit('hilo', { p: p.id, from: w.card, to: next, g: a.g, ok, win, step, stake: w.stake, done });
        if (!done) st.wait = { k: 'hilo', p: p.id, card: next, win, step, stake: w.stake };
        else if (ok) { gain(p, win, emit, 'hilo'); emit('cashout', { p: p.id, amt: win, stake: w.stake }); }
        else if (w.stake) st.pot += w.stake; // a lost Vegas stake goes into the trip fund
      } else return ev;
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
  const reserve = (st, p) => Math.round(Math.max(80, Math.min(500, danger(st, p.id))) * p.risk);

  function ai(st) {
    const w = st.wait;
    if (!w) return null;
    const p = st.players[w.p];
    if (w.k === 'roll') return { type: 'roll' };
    if (w.k === 'buy') {
      const s = SPACES[w.i], left = p.cash - s.p, res = reserve(st, p);
      const k = s.t === 'park' ? countParks(st, p.id) : countRegion(st, p.id, s.g);
      return { type: 'buy', yes: left >= res || (k >= 1 && left >= res * 0.4) };
    }
    if (w.k === 'up') return { type: 'up', yes: p.cash - w.cost >= reserve(st, p) * RULES.aiUp };
    if (w.k === 'fly') {
      const res = reserve(st, p);
      let best = null, bs = 0;
      for (const i of w.opts) {
        const s = SPACES[i];
        let sc = 0;
        if (st.owner[i] < 0) {
          if (p.cash - s.p < res * 0.5) continue;
          const k = s.t === 'park' ? countParks(st, p.id) : countRegion(st, p.id, s.g);
          sc = s.p * 0.3 + k * 120 + 10;
        } else if (s.t === 'city' && st.level[i] < RULES.maxLv) {
          if (p.cash - upCost(i) < res) continue;
          const k = countRegion(st, p.id, s.g);
          sc = cityToll(s.p, st.level[i] + 1, k) - cityToll(s.p, st.level[i], k) + 20;
        } else continue;
        if (sc > bs) { bs = sc; best = i; }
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
        const after = st.level[i] > 0 ? cityToll(s.p, st.level[i] - 1, countRegion(st, p.id, s.g)) : 0;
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
  };
})();
if (typeof module !== 'undefined') module.exports = ZB;

