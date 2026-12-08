/* 走遍美国： interface. Replays engine events on the board, asks people for decisions, runs the computer players. */
(() => {
  'use strict';
  const { SPACES, REGIONS, CHANCE, FATE, WHEEL, QUIZ, QUIZ_PRIZE, HILO, RULES, LEVELS, N } = ZB;
  const ICONS = {"car-side":[640,512,"M147 106.7l-29.8 85.3 122.9 0 0-96-77.9 0c-6.8 0-12.9 4.3-15.1 10.7zM48.6 193.9L86.5 85.6C97.8 53.5 128.1 32 162.1 32L360 32c25.2 0 48.9 11.9 64 32l96.2 128.3C587.1 196.5 640 252.1 640 320l0 16c0 35.3-28.7 64-64 64l-16.4 0c-4 44.9-41.7 80-87.6 80s-83.6-35.1-87.6-80l-144.7 0c-4 44.9-41.7 80-87.6 80s-83.6-35.1-87.6-80l-.4 0c-35.3 0-64-28.7-64-64l0-80c0-30.1 20.7-55.3 48.6-62.1zM440 192l-67.2-89.6c-3-4-7.8-6.4-12.8-6.4l-72 0 0 96 152 0zM152 432a40 40 0 1 0 0-80 40 40 0 1 0 0 80zm360-40a40 40 0 1 0 -80 0 40 40 0 1 0 80 0z"],"truck-pickup":[640,512,"M363.8 96l57.6 96-133.4 0 0-96 75.8 0zM496 192L418.6 63.1C407.1 43.8 386.2 32 363.8 32L256 32c-17.7 0-32 14.3-32 32l0 128-144 0c-26.5 0-48 21.5-48 48l0 80c-17.7 0-32 14.3-32 32s14.3 32 32 32l32.4 0c-.2 2.6-.4 5.3-.4 8 0 48.6 39.4 88 88 88s88-39.4 88-88c0-2.7-.1-5.4-.4-8l160.7 0c-.2 2.6-.4 5.3-.4 8 0 48.6 39.4 88 88 88s88-39.4 88-88c0-2.7-.1-5.4-.4-8l32.4 0c17.7 0 32-14.3 32-32s-14.3-32-32-32l0-80c0-26.5-21.5-48-48-48l-64 0zM112 392a40 40 0 1 1 80 0 40 40 0 1 1 -80 0zm376-40a40 40 0 1 1 0 80 40 40 0 1 1 0-80z"],"motorcycle":[640,512,"M280 16c-13.3 0-24 10.7-24 24s10.7 24 24 24l56.6 0 22.5 48.7-95.1 71.3c-33.4-25.1-75-40-120-40l-56 0c-13.3 0-24 10.7-24 24s10.7 24 24 24l56 0c78.5 0 143.2 59.6 151.2 136l-25.4 0c-11.2-59.2-63.3-104-125.8-104-70.7 0-128 57.3-128 128S73.3 480 144 480c62.5 0 114.5-44.8 125.8-104l50.2 0c13.3 0 24-10.7 24-24l0-22.5c0-45.1 25.7-85.4 65.5-107.7l12.1 26.1c-32.4 23.2-53.5 61.2-53.5 104.1 0 70.7 57.3 128 128 128s128-57.3 128-128-57.3-128-128-128c-10.7 0-21 1.3-30.9 3.8L433.8 160 488 160c13.3 0 24-10.7 24-24l0-48c0-13.3-10.7-24-24-24l-53.3 0c-6.9 0-13.7 2.2-19.2 6.4l-17.1 12.8-24.6-53.3C369.9 21.4 361.4 16 352 16l-72 0zM445.8 300.4l28.4 61.6c5.6 12 19.8 17.3 31.8 11.7s17.3-19.8 11.7-31.8l-28.5-61.6c2.2-.2 4.4-.3 6.7-.3 39.8 0 72 32.2 72 72s-32.2 72-72 72-72-32.2-72-72c0-20.2 8.3-38.5 21.8-51.6zM144 424c-39.8 0-72-32.2-72-72s32.2-72 72-72c31.3 0 58 20 67.9 48L144 328c-13.3 0-24 10.7-24 24s10.7 24 24 24l67.9 0c-9.9 28-36.6 48-67.9 48z"],"van-shuttle":[576,512,"M64 64C28.7 64 0 92.7 0 128L0 336c0 35.3 28.7 64 64 64l.4 0c4 44.9 41.7 80 87.6 80s83.6-35.1 87.6-80l104.7 0c4 44.9 41.7 80 87.6 80 46.1 0 83.9-35.4 87.7-80.5 31.7-3.8 56.3-30.8 56.3-63.5l0-101.3c0-13.8-4.5-27.3-12.8-38.4l-80-106.7C471.1 73.5 452.1 64 432 64L64 64zM504 224l-120 0 0-96 48 0 72 96zM64 224l0-96 96 0 0 96-96 0zm160 0l0-96 96 0 0 96-96 0zM392 392a40 40 0 1 1 80 0 40 40 0 1 1 -80 0zM152 352a40 40 0 1 1 0 80 40 40 0 1 1 0-80z"],"snowflake":[512,512,"M288.2 0c0-17.7-14.3-32-32-32s-32 14.3-32 32l0 62.1-15-15c-9.4-9.4-24.6-9.4-33.9 0s-9.4 24.6 0 33.9l49 49 0 70.6-61.2-35.3-17.9-66.9c-3.4-12.8-16.6-20.4-29.4-17S95.3 98 98.7 110.8l5.5 20.5-53.7-31C35.2 91.5 15.6 96.7 6.8 112s-3.6 34.9 11.7 43.7l53.7 31-20.5 5.5c-12.8 3.4-20.4 16.6-17 29.4s16.6 20.4 29.4 17l66.9-17.9 61.2 35.3-61.2 35.3-66.9-17.9c-12.8-3.4-26 4.2-29.4 17s4.2 26 17 29.4l20.5 5.5-53.7 31C3.2 365.1-2 384.7 6.8 400s28.4 20.6 43.7 11.7l53.7-31-5.5 20.5c-3.4 12.8 4.2 26 17 29.4s26-4.2 29.4-17l17.9-66.9 61.2-35.3 0 70.6-49 49c-9.4 9.4-9.4 24.6 0 33.9s24.6 9.4 33.9 0l15-15 0 62.1c0 17.7 14.3 32 32 32s32-14.3 32-32l0-62.1 15 15c9.4 9.4 24.6 9.4 33.9 0s9.4-24.6 0-33.9l-49-49 0-70.6 61.2 35.3 17.9 66.9c3.4 12.8 16.6 20.4 29.4 17s20.4-16.6 17-29.4l-5.5-20.5 53.7 31c15.3 8.8 34.9 3.6 43.7-11.7s3.6-34.9-11.7-43.7l-53.7-31 20.5-5.5c12.8-3.4 20.4-16.6 17-29.4s-16.6-20.4-29.4-17l-66.9 17.9-61.2-35.3 61.2-35.3 66.9 17.9c12.8 3.4 26-4.2 29.4-17s-4.2-26-17-29.4l-20.5-5.5 53.7-31c15.3-8.8 20.6-28.4 11.7-43.7s-28.4-20.5-43.7-11.7l-53.7 31 5.5-20.5c3.4-12.8-4.2-26-17-29.4s-26 4.2-29.4 17l-17.9 66.9-61.2 35.3 0-70.6 49-49c9.4-9.4 9.4-24.6 0-33.9s-24.6-9.4-33.9 0l-15 15 0-62.1z"],"robot":[640,512,"M352 0c0-17.7-14.3-32-32-32S288-17.7 288 0l0 64-96 0c-53 0-96 43-96 96l0 224c0 53 43 96 96 96l256 0c53 0 96-43 96-96l0-224c0-53-43-96-96-96l-96 0 0-64zM160 368c0-13.3 10.7-24 24-24l32 0c13.3 0 24 10.7 24 24s-10.7 24-24 24l-32 0c-13.3 0-24-10.7-24-24zm120 0c0-13.3 10.7-24 24-24l32 0c13.3 0 24 10.7 24 24s-10.7 24-24 24l-32 0c-13.3 0-24-10.7-24-24zm120 0c0-13.3 10.7-24 24-24l32 0c13.3 0 24 10.7 24 24s-10.7 24-24 24l-32 0c-13.3 0-24-10.7-24-24zM224 176a48 48 0 1 1 0 96 48 48 0 1 1 0-96zm144 48a48 48 0 1 1 96 0 48 48 0 1 1 -96 0zM64 224c0-17.7-14.3-32-32-32S0 206.3 0 224l0 96c0 17.7 14.3 32 32 32s32-14.3 32-32l0-96zm544-32c-17.7 0-32 14.3-32 32l0 96c0 17.7 14.3 32 32 32s32-14.3 32-32l0-96c0-17.7-14.3-32-32-32z"],"bars":[448,512,"M0 96C0 78.3 14.3 64 32 64l384 0c17.7 0 32 14.3 32 32s-14.3 32-32 32L32 128C14.3 128 0 113.7 0 96zM0 256c0-17.7 14.3-32 32-32l384 0c17.7 0 32 14.3 32 32s-14.3 32-32 32L32 288c-17.7 0-32-14.3-32-32zM448 416c0 17.7-14.3 32-32 32L32 448c-17.7 0-32-14.3-32-32s14.3-32 32-32l384 0c17.7 0 32 14.3 32 32z"],"forward-fast":[512,512,"M19.8 477.6c12 5 25.7 2.2 34.9-6.9L224 301.3 224 448c0 12.9 7.8 24.6 19.8 29.6s25.7 2.2 34.9-6.9L448 301.3 448 448c0 17.7 14.3 32 32 32s32-14.3 32-32l0-384c0-17.7-14.3-32-32-32s-32 14.3-32 32l0 146.7-169.4-169.4c-9.2-9.2-22.9-11.9-34.9-6.9S224 51.1 224 64L224 210.7 54.6 41.4c-9.2-9.2-22.9-11.9-34.9-6.9S0 51.1 0 64L0 448c0 12.9 7.8 24.6 19.8 29.6z"],"xmark":[384,512,"M55.1 73.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L147.2 256 9.9 393.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L192.5 301.3 329.9 438.6c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L237.8 256 375.1 118.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L192.5 210.7 55.1 73.4z"],"list-ul":[512,512,"M48 144a48 48 0 1 0 0-96 48 48 0 1 0 0 96zM192 64c-17.7 0-32 14.3-32 32s14.3 32 32 32l288 0c17.7 0 32-14.3 32-32s-14.3-32-32-32L192 64zm0 160c-17.7 0-32 14.3-32 32s14.3 32 32 32l288 0c17.7 0 32-14.3 32-32s-14.3-32-32-32l-288 0zm0 160c-17.7 0-32 14.3-32 32s14.3 32 32 32l288 0c17.7 0 32-14.3 32-32s-14.3-32-32-32l-288 0zM48 464a48 48 0 1 0 0-96 48 48 0 1 0 0 96zM96 256a48 48 0 1 0 -96 0 48 48 0 1 0 96 0z"],"ticket":[576,512,"M64 64C28.7 64 0 92.7 0 128l0 64C0 200.8 7.4 207.7 15.7 210.6 34.5 217.1 48 235 48 256s-13.5 38.9-32.3 45.4C7.4 304.3 0 311.2 0 320l0 64c0 35.3 28.7 64 64 64l448 0c35.3 0 64-28.7 64-64l0-64c0-8.8-7.4-15.7-15.7-18.6-18.8-6.5-32.3-24.4-32.3-45.4s13.5-38.9 32.3-45.4c8.3-2.9 15.7-9.8 15.7-18.6l0-64c0-35.3-28.7-64-64-64L64 64zM416 336l0-160-256 0 0 160 256 0zM112 160c0-17.7 14.3-32 32-32l288 0c17.7 0 32 14.3 32 32l0 192c0 17.7-14.3 32-32 32l-288 0c-17.7 0-32-14.3-32-32l0-192z"]};
  const STOPS = [[887,224],[854,237],[827,267],[784,314],[726,361],[715,405],[744,468],[789,515],[823,573],[803,511],[614,501],[510,509],[483,441],[302,377],[206,341],[267,549],[100,397],[87,363],[153,328],[120,313],[85,273],[35,261],[79,90],[98,46],[112,544],[263,156],[343,274],[638,226],[909,167],[870,216]];
  const SEATS = [
    { name: '小红', icon: 'car-side' },
    { name: '小蓝', icon: 'truck-pickup' },
    { name: '小绿', icon: 'motorcycle' },
    { name: '小紫', icon: 'van-shuttle' },
  ];
  const SAVE_KEY = 'zbmg.save.v2'; // the board changed in v2, so older saves are not offered
  const reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  const $ = (id) => document.getElementById(id);
  const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
  const ico = (name) => { const i = ICONS[name]; return `<svg class="ico" viewBox="0 0 ${i[0]} ${i[1]}" aria-hidden="true"><path d="${i[2]}"/></svg>`; };
  // the picture of stop i, cropped to fill whatever box it is put in
  const art = (i) => `<svg class="art" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><use href="#pic${i}"/></svg>`;
  const who = (p) => `<b class="pn" style="--pc:var(--p${p})">${SEATS[p].name}</b>`;
  // each player's badge is the silhouette of their token
  const PIECES = [{"name":"老爷车","parts":"<path d='M3 50.5L4 44Q5 41 9 41L15.5 41L18.5 35L24 35L26 41L33 42Q37.5 43 37.5 47.5L37.5 50.5Z' fill='FILL' stroke='#2b3138' stroke-width='1.4' stroke-linejoin='round'/><path d='M24 35L27.5 29.5' stroke='#2b3138' stroke-width='1.6' stroke-linecap='round'/><path d='M6 46H35' stroke='#2b3138' stroke-width='.9' opacity='.6'/><circle cx='10.5' cy='50.5' r='5.6' fill='FILL' stroke='#2b3138' stroke-width='1.4'/><circle cx='30' cy='50.5' r='5.6' fill='FILL' stroke='#2b3138' stroke-width='1.4'/><circle cx='10.5' cy='50.5' r='2' fill='#5b636c'/><circle cx='30' cy='50.5' r='2' fill='#5b636c'/><circle cx='36' cy='44.5' r='1.4' fill='#fff8d6' stroke='#2b3138' stroke-width='.8'/>","flat":"<path d='M3 50.5L4 44Q5 41 9 41L15.5 41L18.5 35L24 35L26 41L33 42Q37.5 43 37.5 47.5L37.5 50.5Z'/><circle cx='10.5' cy='50.5' r='5.6'/><circle cx='30' cy='50.5' r='5.6'/>"},{"name":"牛仔靴","parts":"<path d='M12.5 13L25.5 13L26 39Q27.5 43.5 33.5 45.5Q37.5 47 37.5 52L37.5 55.5L19.5 55.5L18.5 52.5L14.5 52.5L13.5 55.5L8.5 55.5L9.5 46Q12 40 12.5 13Z' fill='FILL' stroke='#2b3138' stroke-width='1.4' stroke-linejoin='round'/><path d='M15 19Q19.5 25.5 15 32M23.5 19Q19 25.5 23.5 32M12.6 36H25.8' fill='none' stroke='#2b3138' stroke-width='1' opacity='.65'/><path d='M12 13.5Q19 11 26 13.5' fill='none' stroke='#2b3138' stroke-width='1.6' stroke-linecap='round'/><path d='M8.8 52.6H18.6' stroke='#2b3138' stroke-width='1' opacity='.6'/>","flat":"<path d='M12.5 13L25.5 13L26 39Q27.5 43.5 33.5 45.5Q37.5 47 37.5 52L37.5 55.5L19.5 55.5L18.5 52.5L14.5 52.5L13.5 55.5L8.5 55.5L9.5 46Q12 40 12.5 13Z'/>"},{"name":"热气球","parts":"<path d='M20 3C30.5 3 33.5 12.5 32.5 20.5C31.5 28.5 25.5 33.5 23.2 38L16.8 38C14.5 33.5 8.5 28.5 7.5 20.5C6.5 12.5 9.5 3 20 3Z' fill='FILL' stroke='#2b3138' stroke-width='1.4' stroke-linejoin='round'/><path d='M20 3V38M14 5Q10.5 21 16.8 38M26 5Q29.5 21 23.2 38M8 17.5Q20 20.5 32 17.5' fill='none' stroke='#2b3138' stroke-width='1' opacity='.6'/><path d='M17 38L16.2 45M23 38L23.8 45' stroke='#2b3138' stroke-width='1.1'/><rect x='14.5' y='45' width='11' height='8' rx='1.2' fill='FILL' stroke='#2b3138' stroke-width='1.4'/><path d='M14.8 48.5H25.2' stroke='#2b3138' stroke-width='.9' opacity='.6'/><rect x='18.5' y='53' width='3' height='3.5' fill='FILL' stroke='#2b3138' stroke-width='1'/>","flat":"<path d='M20 3C30.5 3 33.5 12.5 32.5 20.5C31.5 28.5 25.5 33.5 23.2 38L23.8 45H25.5V53H21.5V56.5H18.5V53H14.5V45H16.2L16.8 38C14.5 33.5 8.5 28.5 7.5 20.5C6.5 12.5 9.5 3 20 3Z'/>"},{"name":"帆船","parts":"<path d='M4 55Q8 52 12 55Q16 52 20 55Q24 52 28 55Q32 52 36 55L36 56.8L4 56.8Z' fill='FILL' stroke='#2b3138' stroke-width='1.2' stroke-linejoin='round'/><path d='M5 45.5L35 45.5L31 53L9 53Z' fill='FILL' stroke='#2b3138' stroke-width='1.4' stroke-linejoin='round'/><rect x='18.6' y='6' width='1.8' height='39.5' fill='#5b636c'/><path d='M21 9L21 43L34 43Z' fill='FILL' stroke='#2b3138' stroke-width='1.3' stroke-linejoin='round'/><path d='M18 13L18 43L7.5 43Z' fill='FILL' stroke='#2b3138' stroke-width='1.3' stroke-linejoin='round'/><path d='M20.4 6L26 7.8L20.4 9.6Z' fill='FILL' stroke='#2b3138' stroke-width='.9'/>","flat":"<path d='M21 9L21 43L34 43ZM18 13L18 43L7.5 43ZM5 45.5L35 45.5L31 53L9 53ZM4 55Q8 52 12 55Q16 52 20 55Q24 52 28 55Q32 52 36 55L36 56.8L4 56.8ZM18.6 6H20.4V45.5H18.6Z'/>"}];
  const BODY_UNUSED = 'M7 57C5.5 47 9.5 38.5 12.5 34C8.5 30.5 7.5 25.5 8.5 20.5C10 13 14.5 10 20 10S30 13 31.5 20.5C32.5 25.5 31.5 30.5 27.5 34C30.5 38.5 34.5 47 33 57Z';
  const pieceFlat = (p) => `<svg class="ico" viewBox="2 0 36 58" aria-hidden="true">${(PIECES[p].flat || '').replace(/'/g, '"')}</svg>`;
  const badge = (p) => `<span class="badge" style="--pc:var(--p${p})">${pieceFlat(p)}</span>`;
  const tint = (i) => (SPACES[i].g ? 'g-' + SPACES[i].g : 't-park');
  // the three kinds of stop where something unexpected happens
  const DECK = {
    chance: { tab: '机会', kind: 'event', g: 'var(--yellow)', cards: CHANCE },
    fate: { tab: '命运', kind: 'fate', g: 'var(--fate)', cards: FATE },
  };
  const GAMES = { wheel: '幸运转盘', quiz: '知识问答', hilo: '猜大小' };
  const label = (i) => SPACES[i].road || SPACES[i].n;
  const english = (i) => (SPACES[i].t === 'gas' ? SPACES[i].en : `${SPACES[i].en}, ${SPACES[i].ab}`);
  // the price of a stop and the cost of an upgrade in this game's mode (a duel can price them differently)
  const price = (i, s) => (ZB.priceOf ? ZB.priceOf(i, s || view || st) : SPACES[i].p);
  const upPrice = (i, s) => ZB.upCost(i, s || view || st);
  const FT = () => (ZB.DUEL && ZB.DUEL.finalToll) || 2, FL = () => (ZB.DUEL && ZB.DUEL.finalLap) || 2;
  const raw = (ms) => new Promise((r) => setTimeout(r, ms));
  // The board is laid out as it is seen from the start corner: ten stops across and seven down, start in the near
  // corner, the route leaving along the bottom row. Stops on the rim are one unit wide and one and a half deep.
  const cellOf = (i) => (i <= 9 ? [9 - i, 6] : i <= 15 ? [0, 15 - i] : i <= 24 ? [i - 15, 0] : [9, i - 24]);
  const sideOf = (c, r) => ((c === 0 || c === 9) && (r === 0 || r === 6) ? 'corner' : r === 6 ? 's-b' : r === 0 ? 's-t' : c === 0 ? 's-l' : 's-r');
  const lead = (n) => (n === 0 ? 0 : 0.5 + n), span = (n, last) => (n === 0 || n === last ? 1.5 : 1);

  let st = null;      // engine state; null while the lobby is showing
  let view = null;    // the snapshot currently drawn
  const D_OPTS = (ZB.DUEL && ZB.DUEL.roundOptions) || [20, 30, 40], D_DEF = (ZB.DUEL && ZB.DUEL.rounds) || 30;
  let cfg = { mode: 'classic', n: 3, humans: 1, rounds: 30, opp: 'ai', drounds: D_DEF };
  let fast = false, busy = false, run = 0, pick = null, chips = [], history = [], lastFocus = null, signKey = '', sweepTimer = 0;
  let lastCost = [0, 0], skipWhy = [], curEv = '', curAt = 0, lastMult = [1, 1], multShown = [false, false], mpShown = [false, false], lastShown = [false, false];
  let duelView = false, shownRound = 0, comeback = [false, false];
  const cameBack = (s, p) => { const a = worthOf(s, p), b = worthOf(s, 1 - p); return a < b; }; // the board is dressed for a duel (in a duel game, or the lobby has duel picked)
  let stats = null;     // what happened this game, for the victory screen
  // an online guest with more moves already waiting replays quicker until it has caught up
  const behind = () => net.on && net.queue.length > 0;
  const pause = (ms) => raw(fast || behind() ? ms * 0.35 : ms);
  const isDuel = () => !!(st && st.mode === 'duel');
  // an effect may run long; the game only waits for it so long
  const upTo = (pr, ms) => Promise.race([Promise.resolve(pr).catch(() => {}), raw(fast || behind() ? ms * 0.5 : ms)]);
  // FX is another layer: any call to it must never stop the game
  const fx = (name, ...args) => { try { const f = window.FX && FX[name]; return f ? f.apply(FX, args) : undefined; } catch (err) { return undefined; } };
  const SVG = {
    bolt: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M13.6 1.8L4.2 13.6h6.3l-1.2 8.6 9.6-12.3h-6.4z"/></svg>',
    shield: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.6l8.6 3.1v6.4c0 5.4-3.6 9.6-8.6 11.3C7 20.7 3.4 16.5 3.4 11.1V4.7z"/><path d="M12 6.6l1.5 3.1 3.4.4-2.5 2.3.7 3.4-3.1-1.7-3 1.7.6-3.4-2.5-2.3 3.4-.4z" fill="#fff"/></svg>',
    raid: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 2.5h2v9.2h-2z"/><path d="M4.6 3.4l13.2 2.8-.4 2-13.2-2.8z"/><path d="M15.9 7.2v4" stroke="currentColor" stroke-width="1.5" fill="none"/><circle cx="15.9" cy="15.3" r="4.6"/><path d="M2 21.5h9" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    swap: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    crown: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/></svg>',
    rocket: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5c3.6 2.6 5 6.4 4.6 11.2l2.6 3.6-1.2 3.6-3.4-2.2H9.4L6 19.9l-1.2-3.6 2.6-3.6C7 7.9 8.4 4.1 12 1.5z"/><circle cx="12" cy="9" r="1.9" fill="#fff"/><path d="M10.6 19.4h2.8L12 23z"/></svg>',
  };

  const frame = $('frame'), board = $('board'), crew = $('crew'), lobby = $('lobby'), post = $('post');
  const cells = Array.from(board.querySelectorAll('.cell'));
  const tops = cells.map((c) => c.querySelector('.top'));
  const toks = Array.from(board.querySelectorAll('.tok'));
  const bodies = toks.map((t) => t.querySelector('.body'));
  const shades = toks.map((t) => t.querySelector('.sh'));
  const marks = Array.from(document.querySelectorAll('.map .mk'));
  const stops = Array.from(document.querySelectorAll('.map .stop'));
  const btns = $('btns'), logEl = $('log'), roundEl = $('round'), rn = $('rn'), rt = $('rt'), prog = $('prog');
  const diceEl = $('dice'), dws = Array.from(diceEl.querySelectorAll('.dw')), dies = dws.map((d) => d.querySelector('.die'));
  const sheet = $('sheet'), sheetBody = $('sheet-body'), sheetCard = $('sheet-card'), sheetX = $('sheet-x');
  const speedBtn = $('t-speed');
  const pitchHTML = logEl.innerHTML;
  const setFast = (on) => {
    fast = on;
    fx('setFast', !!on);
    speedBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    speedBtn.setAttribute('aria-label', on ? '让电脑恢复正常速度' : '让电脑走快一点');
  };

  // ------------------------------------------------------------------ drawing
  function buildCrew(list, duel) {
    duelView = !!duel;
    frame.dataset.duel = duel ? '1' : '';
    crew.classList.toggle('duel', duelView);
    if (duel) {
      // two players face each other across the round counter, with the tug-of-war of their worth underneath
      const panel = (pl, p) => `<button type="button" class="chip dp${p ? ' r' : ''}" data-p="${p}" style="--pc:var(--p${p});--pd:var(--p${p}d)">`
        + `<span class="dtop">${badge(p)}<span class="who">${SEATS[p].name}${pl.ai ? ico('robot') : ''}<span class="ice" hidden>${ico('snowflake')}</span></span></span>`
        + `<span class="cash"></span>`
        + `<span class="dstat"><span class="en" title="能量">${SVG.bolt}<span class="pips">${'<i></i>'.repeat(12)}</span><em>0</em></span>`
        + `<span class="shd" title="防护罩">${'<i>' + SVG.shield + '</i>'}${'<i>' + SVG.shield + '</i>'}${'<i>' + SVG.shield + '</i>'}</span></span>`
        + `<span class="tix" hidden><i></i></span><span class="hold"></span></button>`;
      crew.innerHTML = panel(list[0], 0)
        + `<div class="vs" id="vs" aria-live="polite"><small class="vs-l">第</small><b class="vs-n"><span>1</span><i></i></b><small class="vs-r">回合</small><span class="vs-pot"><i>基金</i><b>$0</b></span></div>`
        + panel(list[1], 1)
        + `<div class="tug" id="tug" aria-hidden="true"><i class="tl"></i><i class="tr"></i><i class="tick t0" title="逆袭线"></i><i class="tick t1"></i><span class="knot"><b></b></span></div>`;
      chips = Array.from(crew.querySelectorAll('.chip'));
      return;
    }
    crew.innerHTML = list.map((pl, p) =>
      `<button type="button" class="chip" data-p="${p}" style="--pc:var(--p${p})">${badge(p)}<span class="who">${SEATS[p].name}<span class="ice" hidden>${ico('snowflake')}</span><span class="tix" hidden>${ico('ticket')}<i></i></span>${pl.ai ? ico('robot') : ''}</span><span class="cash"></span><span class="hold"></span></button>`).join('');
    chips = Array.from(crew.children);
  }

  function flash(elm, cls) {
    elm.classList.add(cls);
    setTimeout(() => elm.classList.remove(cls), 700);
  }

  // Count a cash figure up or down to its new value.
  function tween(elm, from, to) {
    const id = (elm.tw = (elm.tw || 0) + 1);
    if (reduced) { elm.textContent = money(to); return; }
    const t0 = performance.now();
    const tick = (t) => {
      if (elm.tw !== id) return;
      const k = Math.min(1, (t - t0) / 420);
      elm.textContent = money(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function floatDelta(chip, d) {
    const e = document.createElement('span');
    e.className = 'delta ' + (d > 0 ? 'up' : 'down');
    e.textContent = (d > 0 ? '+' : '−') + money(Math.abs(d));
    chip.appendChild(e);
    setTimeout(() => e.remove(), 1200);
  }

  // Where a piece stands on stop i, in units of one stop's width from the board's far corner. On the rim the far half
  // of a stop is kept for its building, so pieces stand on the near half, side by side across its width.
  function spot(i, k, n) {
    const [c, r] = cellOf(i), t = k - (n - 1) / 2, side = sideOf(c, r);
    if (side === 'corner') return [lead(c) + 0.75 + t * 0.4 + 0.1 + k * 0.02, lead(r) + 0.75 - t * 0.4 + 0.1 + k * 0.02];
    const across = 0.5 + t * 0.3, deep = 1.08 + k * 0.02;
    return side === 's-b' || side === 's-t' ? [lead(c) + across, lead(r) + deep] : [lead(c) + deep, lead(r) + across];
  }
  // a stop's roof is always at the same height; buildings stand on it
  const rise = () => 'var(--base)';
  function putTok(p, i, k, n) {
    const [x, y] = spot(i, k, n);
    toks[p].style.left = `calc(var(--a) * ${x.toFixed(3)})`;
    toks[p].style.top = `calc(var(--a) * ${y.toFixed(3)})`;
    const m = STOPS[i];
    marks[p].style.transform = `translate(${m[0] + (k - (n - 1) / 2) * 30}px,${m[1]}px)`;
  }
  function seatTokens(s) {
    const at = {};
    s.pos.forEach((i, p) => { if (!s.out[p]) (at[i] = at[i] || []).push(p); });
    Object.keys(at).forEach((i) => at[i].forEach((p, k) => {
      putTok(p, +i, k, at[i].length);
      toks[p].style.setProperty('--z', rise(s.level[i]));
    }));
    toks.forEach((t, p) => {
      const gone = p >= s.pos.length || s.out[p];
      t.hidden = gone;
      marks[p].style.display = gone ? 'none' : '';
      t.classList.toggle('act', p === s.cur);
      marks[p].classList.toggle('act', p === s.cur);
    });
  }

  function render(s) {
    view = s;
    const b = { owner: s.owner, level: s.level, mode: s.mode };
    cells.forEach((c, i) => {
      if (!ZB.ownable(i)) return;
      const sp = SPACES[i], o = s.owner[i], park = sp.t === 'park';
      if (o < 0) c.removeAttribute('data-o'); else c.dataset.o = o;
      c.style.setProperty('--lv', s.level[i]);
      if (!park) c.dataset.lv = s.level[i];
      // a building rises out of its lot when it is bought or upgraded
      const key = o < 0 ? '' : o + ':' + s.level[i];
      if (c.built !== undefined && c.built !== key && o >= 0 && !reduced) {
        const bld = c.querySelector('.bld');
        bld.classList.remove('rise'); void bld.offsetWidth; bld.classList.add('rise');
      }
      c.built = key;
      stops[i].style.fill = o < 0 ? '' : `var(--p${o})`;
      tops[i].setAttribute('aria-label', o < 0 ? `${sp.n}，没有主人，售价 ${money(price(i, s))}` : `${sp.n}，${SEATS[o].name}的${park ? '公园' : LEVELS[s.level[i]]}，${park ? '门票' : '过路费'} ${money(ZB.toll(b, i))}`);
    });
    chips.forEach((c, p) => {
      const cash = c.querySelector('.cash'), was = cash.dataset.v === undefined ? null : +cash.dataset.v, now = s.cash[p];
      if (s.out[p]) { cash.tw = 0; cash.textContent = '破产'; }
      else if (was === null) cash.textContent = money(now);
      else if (was !== now) { tween(cash, was, now); floatDelta(c, now - was); flash(c, now > was ? 'up' : 'down'); }
      cash.dataset.v = now;
      // the little bar under the cash: one segment per property, in its region's colour
      const mine = [];
      s.owner.forEach((o, i) => { if (o === p) mine.push(i); });
      const hold = c.querySelector('.hold'), key = mine.join(',');
      if (hold.dataset.k !== key) {
        const had = (hold.dataset.k || '').split(',');
        hold.innerHTML = mine.map((i) => `<i class="${tint(i)}"${had.indexOf(String(i)) >= 0 ? ' style="animation:none"' : ''}></i>`).join('');
        hold.dataset.k = key;
      }
      c.querySelector('.ice').hidden = !(s.skip[p] > 0) || s.out[p];
      const tix = c.querySelector('.tix'), n = (s.shield && s.shield[p]) || 0;
      tix.hidden = !n || s.out[p];
      tix.lastElementChild.textContent = n > 1 ? n : '';
      c.classList.toggle('cur', !!st && !st.over && s.cur === p);
      // low cash: less than the biggest toll an opponent could charge right now
      let worst = 0;
      if (st && !st.over && !s.out[p]) s.owner.forEach((o, i) => { if (o >= 0 && o !== p && !s.out[o]) worst = Math.max(worst, ZB.toll(s, i) * (s.final ? FT() : 1)); });
      c.classList.toggle('low', worst > 0 && now < worst && !s.out[p]);
      c.classList.toggle('out', s.out[p]);
      c.setAttribute('aria-label', `${SEATS[p].name}，${s.out[p] ? '已破产' : `现金 ${money(now)}，${mine.length} 处产业${n ? (isDuel() ? `，${n} 个防护罩` : `，${n} 张会员卡`) : ''}`}`);
    });
    seatTokens(s);
    if (duelView) renderDuel(s);
  }

  // worth from a snapshot: cash plus what was paid for the land and the buildings on it
  const worthOf = (s, p) => s.cash[p] + s.owner.reduce((a, o, i) => a + (o === p ? ZB.invested(s, i) : 0), 0);

  function renderDuel(s) {
    chips.forEach((c, p) => {
      const en = (s.energy && s.energy[p]) || 0, sh = (s.shield && s.shield[p]) || 0;
      const box = c.querySelector('.en'), was = +(box.dataset.v || 0);
      Array.from(box.querySelectorAll('.pips i')).forEach((pip, k) => {
        const on = k < en;
        if (on && !pip.classList.contains('on') && was !== undefined && box.dataset.v !== undefined) {
          pip.style.animationDelay = `${(k - was) * 45}ms`;
          pip.classList.add('new');
          setTimeout(() => pip.classList.remove('new'), 700 + (k - was) * 45);
        }
        pip.classList.toggle('on', on);
      });
      box.querySelector('em').textContent = en;
      if (box.dataset.v !== undefined && en < was && !reduced) flash(box, 'spent');
      box.dataset.v = en;
      const shd = c.querySelector('.shd');
      Array.from(shd.children).forEach((x, k) => x.classList.toggle('on', k < sh));
      shd.dataset.n = sh;
      c.querySelector('.tix').hidden = true;
    });
    // tug of war: each side's share of the two players' worth
    const a = Math.max(0, worthOf(s, 0)), b = Math.max(0, worthOf(s, 1)), k = a + b > 0 ? a / (a + b) : 0.5;
    const tug = $('tug');
    if (tug) {
      tug.style.setProperty('--k', (Math.min(0.94, Math.max(0.06, k)) * 100).toFixed(1) + '%');
      tug.dataset.lead = Math.abs(a - b) < 1 ? '' : a > b ? '0' : '1';
      tug.querySelector('.knot b').textContent = a === b ? '平' : money(Math.abs(a - b));
    }
    const vs = $('vs');
    if (vs && s.pot !== undefined) {
      const pb = vs.querySelector('.vs-pot b'), was = pb.dataset.v === undefined ? null : +pb.dataset.v;
      if (was === null) pb.textContent = money(s.pot);
      else if (was !== s.pot) { tween(pb, was, s.pot); flash(vs.querySelector('.vs-pot'), s.pot > was ? 'up' : 'down'); }
      pb.dataset.v = s.pot;
    }
    renderBounties(s);
    renderMatchPoint(s);
  }
  function renderMatchPoint(s) {
    cells.forEach((c) => { c.classList.remove('mpc'); c.style.removeProperty('--mc'); });
    if (!st || !isDuel() || frame.dataset.mode !== 'play') { chips.forEach((c) => c.classList.remove('mp')); return; }
    [0, 1].forEach((p) => {
      const list = matchOf(s, p);
      if (chips[p]) chips[p].classList.toggle('mp', list.length > 0);
      list.forEach((i) => { cells[i].classList.add('mpc'); cells[i].style.setProperty('--mc', `var(--p${p})`); });
      if (list.length && !mpShown[p]) {
        mpShown[p] = true;
        const me = decider(p) === 'me' && !hotseat();
        say(`${who(p)} 到了<b>垄断赛点</b>：再拿下 ${list.map((i) => label(i)).join(' / ')} 就直接获胜。`);
        fx('sfx', 'alarm');
        fx('banner', me ? '垄断赛点!' : `${SEATS[p].name} 垄断赛点!`, { tone: me ? 'gold' : 'red', sub: `再拿下 ${list.map((i) => label(i)).join(' / ')} 就直接获胜`, ms: 1700, pulse: true });
      }
      if (!list.length) mpShown[p] = false;
    });
  }

  function setRound(s) {
    rn.textContent = s.round;
    rt.textContent = st.rounds ? '/' + st.rounds : '';
    roundEl.setAttribute('aria-label', `第 ${s.round} 回合` + (st.rounds ? `，共 ${st.rounds} 回合` : ''));
    prog.hidden = !st.rounds;
    if (st.rounds) prog.firstElementChild.style.transform = `scaleX(${Math.min(1, s.round / st.rounds)})`;
    const vs = $('vs');
    if (vs && duelView) {
      const fin = !!(s.final || st.final);
      frame.dataset.final = fin ? '1' : '';
      vs.classList.toggle('fin', fin);
      const left = Math.max(0, st.rounds - s.round + 1);
      vs.querySelector('.vs-l').textContent = fin ? '决胜时刻' : '第';
      vs.querySelector('.vs-n span').textContent = fin ? left : s.round;
      vs.querySelector('.vs-n i').textContent = fin ? '' : '/' + st.rounds;
      vs.querySelector('.vs-r').textContent = fin ? (left > 1 ? '回合后结束' : '最后一回合') : '回合';
      vs.setAttribute('aria-label', fin ? `决胜时刻，还剩 ${left} 回合` : `第 ${s.round} 回合，共 ${st.rounds} 回合`);
    }
  }

  // ------------------------------------------------------------------ bounties (duel)
  const BOUNTY = {
    toll: { t: '收一次过路费', pic: 29, s: '收过路费' }, lap: { t: '经过起点', pic: 0, s: '经过起点' }, buy: { t: '买下 2 处产业', pic: 1, s: '买 2 处产业' },
    up: { t: '升级一次城市', pic: 21, s: '升级城市' }, double: { t: '掷出对子', pic: 18, s: '掷出对子' }, big: { t: '一次掷出 10 点以上', pic: 17, s: '掷出 10+' },
    card: { t: '抽一张机会/命运卡', pic: 3, s: '抽一张卡' }, park: { t: '停在国家公园', pic: 25, s: '到国家公园' }, mult: { t: '用倍率掷一次骰子', pic: 9, s: '开倍率掷骰' },
    game: { t: '玩一次小游戏', pic: 19, s: '玩小游戏' }, raid: { t: '拆迁成功一次', pic: 12, s: '拆迁成功' }, pot: { t: '领走旅行基金', pic: 15, s: '领旅行基金' },
    trio: { t: '拥有同一地区 2 座城市', pic: 27, s: '同区 2 城' },
  };
  const bountyText = (id) => (ZB.BOUNTIES && ZB.BOUNTIES[id] && ZB.BOUNTIES[id].x) || (BOUNTY[id] && BOUNTY[id].t) || id;
  const prizeOf = (b) => {
    const z = b && b.prize;
    if (typeof z === 'number') return { cash: z, energy: 0, shield: 0 };
    return { cash: (z && z.cash) || 0, energy: (z && z.energy) || 0, shield: (z && z.shield) || 0, raid: (z && z.raid) || 0 };
  };
  const prizeHTML = (z) => [z.cash ? `<b>${money(z.cash)}</b>` : '', z.energy ? `<span class="pe">${SVG.bolt}${z.energy}</span>` : '', z.shield ? `<span class="ps">${SVG.shield}${z.shield > 1 ? z.shield : ''}</span>` : '', z.raid ? `<span class="pr">${SVG.raid}</span>` : ''].filter(Boolean).join('');
  const prizeText = (z) => [z.cash ? money(z.cash) : '', z.energy ? `${z.energy} 点能量` : '', z.shield ? `${z.shield > 1 ? z.shield + ' 个' : ''}防护罩` : '', z.raid ? '一次拆迁队' : ''].filter(Boolean).join(' + ');
  const bountiesEl = $('bounties');
  function bountyCard(b, k) {
    const m = { t: bountyText(b.id), pic: (BOUNTY[b.id] || { pic: 0 }).pic }, need = Math.max(1, b.need || 1);
    const pipsFor = (p) => `<span class="bp" style="--pc:var(--p${p})">${Array.from({ length: need }, (_, j) => `<i${j < ((b.have && b.have[p]) || 0) ? ' class="on"' : ''}></i>`).join('')}</span>`;
    return `<div class="bty" data-b="${k}" data-id="${b.id}" title="悬赏：${m.t}，奖励 ${prizeText(prizeOf(b))}"><span class="pv">${art(m.pic)}</span>`
      + `<span class="bt">${(BOUNTY[b.id] && BOUNTY[b.id].s) || m.t}</span><span class="bprog">${pipsFor(0)}<span class="bprize">${prizeHTML(prizeOf(b))}</span>${pipsFor(1)}</span></div>`;
  }
  function renderBounties(s, flip) {
    const list = s.bounties;
    if (!list || !list.length) { bountiesEl.hidden = true; return; }
    bountiesEl.hidden = frame.dataset.mode === 'lobby';
    const key = list.map((b) => b.id + ':' + (b.have || []).join('/')).join('|');
    if (bountiesEl.dataset.k === key && !flip) return;
    const old = Array.from(bountiesEl.children);
    list.forEach((b, k) => {
      const card = old[k];
      if (!card || card.dataset.id !== b.id || flip === k) {
        const tmp = document.createElement('div');
        tmp.innerHTML = bountyCard(b, k);
        const n = tmp.firstElementChild;
        if (card) card.replaceWith(n); else bountiesEl.appendChild(n);
        if (card && !reduced) { n.classList.add('flip'); setTimeout(() => n.classList.remove('flip'), 700); }
        return;
      }
      // progress only: the new pips pop
      [0, 1].forEach((p) => {
        const have = (b.have && b.have[p]) || 0;
        Array.from(card.querySelectorAll('.bprog > .bp')[p].querySelectorAll('i')).forEach((pip, j) => {
          const on = j < have;
          if (on && !pip.classList.contains('on') && !reduced) { pip.classList.add('popin'); setTimeout(() => pip.classList.remove('popin'), 600); fx('sfx', 'pop'); }
          pip.classList.toggle('on', on);
        });
      });
      const near = (b.have || []).some((h) => (b.need || 1) > 1 && h === (b.need || 1) - 1);
      card.classList.toggle('near', near);
    });
    while (bountiesEl.children.length > list.length) bountiesEl.lastElementChild.remove();
    bountiesEl.dataset.k = key;
  }

  function here(i) {
    cells.forEach((c, k) => c.classList.toggle('here', k === i));
    stops.forEach((c, k) => c.classList.toggle('on', k === i));
  }

  // A stop jumps up from the board for a moment, and so does anyone standing on it.
  function pop(i) {
    const els = [cells[i]];
    if (view) view.pos.forEach((at, p) => { if (at === i && !view.out[p]) els.push(toks[p]); });
    els.forEach((c) => {
      c.classList.remove('pop');
      void c.offsetWidth;
      c.classList.add('pop');
      clearTimeout(c.popTimer);
      c.popTimer = setTimeout(() => c.classList.remove('pop'), 620);
    });
  }

  // The stops rise and fall once round the ring, in travel order.
  function sweep() {
    if (reduced) return;
    board.querySelectorAll('.pop').forEach((c) => c.classList.remove('pop'));
    board.classList.remove('sweep');
    void board.offsetWidth;
    board.classList.add('sweep');
    clearTimeout(sweepTimer);
    sweepTimer = setTimeout(() => board.classList.remove('sweep'), 1700);
  }

  function say(html) {
    history.push(html);
    if (history.length > 200) history.shift();
    const li = document.createElement('li');
    li.innerHTML = html;
    logEl.appendChild(li);
    while (logEl.childElementCount > 5) logEl.firstElementChild.remove();
  }

  // ------------------------------------------------------------------ the card under the board
  // o: kind (place | event | plain | turn), g (sign colour), b (keyline colour), tab, title, en, pic (stop number), badge, text, facts, html, grey
  function setSign(o) {
    const key = [o.kind, o.title, o.pic, o.tab || ''].join('|');
    const body = o.html || `${o.text ? `<p>${o.text}</p>` : ''}${o.facts ? `<div class="facts">${o.facts}</div>` : ''}`;
    const say = key === signKey ? post.querySelector('.say') : null;
    if (say) {
      // the same card: only its message changes
      say.innerHTML = body;
      if (!reduced && say.animate) say.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
      return;
    }
    post.innerHTML = `<div class="sign k-${o.kind}${o.grey ? ' grey' : ''}" style="--g:${o.g}${o.b ? `;--b:${o.b}` : ''}">`
      + `<div class="pv">${art(o.pic)}${o.tab ? `<span class="tab">${o.tab}</span>` : ''}${o.badge || ''}</div>`
      + `<div class="txt"><h2>${o.title}${o.en ? `<span>${o.en}</span>` : ''}</h2><div class="say">${body}</div></div></div>`;
    const card = post.firstElementChild;
    if (!reduced && card.animate) card.animate([{ opacity: 0.3, transform: 'translateY(.5em)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' });
    signKey = key;
  }

  function signTurn(p, again, s) {
    const d = decider(p), mine = s.owner.filter((o) => o === p).length;
    setSign({
      kind: 'turn', g: 'var(--card)', b: `var(--p${p})`, title: `${SEATS[p].name}的回合`, pic: s.pos[p], badge: badge(p),
      text: `现在在${label(s.pos[p])}。` + (again ? '掷出了对子，可以再掷一次。' : d === 'me' ? '掷骰子，沿公路往前走。' : st.players[p].ai || d === 'ai' ? '电脑玩家正在行动。' : `等${SEATS[p].name}掷骰子。`),
      facts: `<span>现金 <b>${money(s.cash[p])}</b></span><span>产业 <b>${mine}</b> 处</span>`,
    });
  }

  function signSpace(i, s, note) {
    const sp = SPACES[i], b = { owner: s.owner, level: s.level, mode: s.mode }, en = english(i);
    // in a duel's final phase Alaska costs a fine, not a turn
    const text = note || (sp.t === 'snow' && s.mode === 'duel' && s.final ? `暴风雪封路。决胜时刻不停回合，改罚 ${money((ZB.DUEL && ZB.DUEL.finalSnowFine) || 200)} 进旅行基金。` : sp.d);
    if (ZB.ownable(i)) {
      const o = s.owner[i], park = sp.t === 'park', fee = park ? '门票' : '过路费';
      const facts = o < 0
        ? `<span>售价 <b>${money(price(i, s))}</b></span><span>${fee} <b>${money(park ? ZB.parkFee ? ZB.parkFee(1, s) : RULES.park[0] : ZB.cityToll(sp.p, 0, 1, s))}</b> 起</span>`
        : `<span>${who(o)} 的${park ? '公园' : LEVELS[s.level[i]]}</span><span>${fee} <b>${money(ZB.toll(b, i))}</b></span>`;
      setSign({ kind: 'place', g: `var(--${park ? 'park' : sp.g})`, tab: park ? '国家公园' : REGIONS[sp.g].n, title: sp.n, en, text, facts, pic: i });
    } else if (DECK[sp.t]) {
      const d = DECK[sp.t];
      setSign({ kind: d.kind, g: d.g, tab: d.tab, title: sp.road, en, text, pic: i });
    } else if (sp.t === 'fun') {
      setSign({ kind: 'fun', g: 'var(--fun)', tab: '小游戏', title: sp.n, en, text, pic: i });
    } else {
      setSign({ kind: 'plain', g: 'var(--paint)', title: sp.n, en, text, facts: sp.t === 'pot' ? `<span>旅行基金 <b>${money(s.pot)}</b></span>` : '', pic: i });
    }
  }

  function cardEffect(c) {
    switch (c.k) {
      case 'gain': return `得到 <b>${money(c.a)}</b>`;
      case 'pay': return `付 <b>${money(c.a)}</b>`;
      case 'each+': return `每人给你 <b>${money(c.a)}</b>`;
      case 'each-': return `付给每人 <b>${money(c.a)}</b>`;
      case 'prop': return `每处产业付 <b>${money(c.a)}</b>`;
      case 'move': return c.a > 0 ? `前进 <b>${c.a}</b> 格` : `后退 <b>${-c.a}</b> 格`;
      case 'goto': return c.to === 0 ? '回到起点' : `前往${label(c.to)}`;
      case 'park': return '前往最近的国家公园';
      case 'snow': return '在阿拉斯加停一回合';
      case 'up': return '最贵的城市免费升一级';
      case 'bonus': return `每处产业得 <b>${money(c.a)}</b>`;
      case 'tax': return `交出现金的 <b>${c.a}%</b>`;
      case 'steal': return `最有钱的旅伴给你 <b>${money(c.a)}</b>`;
      case 'swap': return '和一位旅伴交换位置';
      case 'storm': return '一栋建筑少一层';
      case 'stuck': return '原地停一回合';
      case 'shield': return isDuel() ? '得到一个防护罩（挡一次过路费或拆迁）' : '得到一张会员卡';
      case 'fun': return '玩一局小游戏';
      case 'choice': return '二选一';
      case 'raid': return '叫来拆迁队，拆对手一座城市';
      case 'energy': return `得到 <b>${c.a}</b> 点能量`;
      case 'gamble': return `掷骰子，${c.need} 点以上赢 <b>${money(c.a)}</b>，否则输 <b>${money(c.lose)}</b>`;
    }
    return '';
  }
  const plain = (html) => html.replace(/<\/?b>/g, '');
  // the classic membership card is a 防护罩 in a duel, and it blocks raids too
  const duelWords = (t) => (isDuel() && t ? String(t).replace(/酒店会员卡/g, '酒店防护罩').replace(/会员卡/g, '防护罩').replace(/下一次过路费全免/g, '挡下一次过路费或拆迁') : t);

  function buttons(list) {
    btns.innerHTML = '';
    btns.classList.remove('pad');
    list.forEach((b) => {
      const e = document.createElement('button');
      e.type = 'button';
      e.className = 'btn' + (b.main ? ' main' : '') + (b.cta ? ' cta' : '') + (b.tint != null ? ' tint' : '');
      if (b.tint != null) e.style.setProperty('--pc', `var(--p${b.tint})`);
      e.innerHTML = b.t;
      e.disabled = !!b.off;
      e.addEventListener('click', b.go);
      btns.appendChild(e);
    });
    clockAttach();
  }
  const ack = (text) => new Promise((res) => buttons([{ t: text, main: true, go: () => { buttons([]); res(); } }]));

  // ------------------------------------------------------------------ animation
  // Each die is a cube lying on the board. These turns bring the face with that many pips to the top.
  const FACE = { 1: [0, 0], 2: [-90, 0], 3: [0, -90], 4: [0, 90], 5: [90, 0], 6: [0, 180] };
  const turned = [[0, 0], [0, 0]];
  function setDie(k, v, spin) {
    if (spin) { turned[k][0] += 360 * spin[0]; turned[k][1] += 360 * spin[1]; }
    dies[k].style.setProperty('--rx', FACE[v][0] + turned[k][0] + 'deg');
    dies[k].style.setProperty('--ry', FACE[v][1] + turned[k][1] + 'deg');
  }

  async function rollDice(vals) {
    const dur = reduced ? 0 : fast ? 360 : 800;
    diceEl.style.setProperty('--dur', dur + 'ms');
    vals.forEach((v, k) => {
      // whole extra turns make the cube tumble on its way to the face it lands on
      setDie(k, v, reduced ? null : k ? [-2, 2] : [2, -1]);
      if (reduced) return;
      dws[k].classList.remove('toss');
      void dws[k].offsetWidth;
      dws[k].classList.add('toss');
    });
    await raw(dur);
    await pause(340);
  }

  // A piece leaves the board by rising off its stop; its shadow is moved back down by as much, so it stays on the roof.
  const lifted = (em) => `translateZ(calc(var(--z, var(--base)) + 1px + ${em}em))`;
  const grounded = (em, scale) => `translateZ(calc(.3px - ${em}em)) scale(${scale})`;
  function jump(p, em, ms, at) {
    const t = toks[p], sh = shades[p];
    if (!t.animate) return;
    const frames = (f) => [Object.assign({ offset: 0 }, f(0, 1)), Object.assign({ offset: at }, f(em, 1 - Math.min(0.45, em * 0.12))), Object.assign({ offset: 1 }, f(0, 1))];
    t.animate(frames((e) => ({ transform: lifted(e) })), { duration: ms, easing: 'ease-in-out' });
    sh.animate(frames((e, k) => ({ transform: grounded(e, k), opacity: k })), { duration: ms, easing: 'ease-in-out' });
  }

  // The title deed of a stop just bought: it turns over above the stop, comes forward, then flies into the buyer's chip.
  async function deed(p, i, s, mark) {
    if (reduced) { await pause(900); return; }
    const sp = SPACES[i], park = sp.t === 'park', b = { owner: s.owner, level: s.level, mode: s.mode };
    const from = tops[i].getBoundingClientRect(), to = chips[p] && chips[p].getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'deed ' + tint(i);
    el.style.setProperty('--pc', `var(--p${p})`);
    el.style.setProperty('--pd', `var(--p${p}d)`);
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<span class="dh"><small>${park ? '国家公园' : REGIONS[sp.g].n}地契</small><b>${sp.n}</b></span><span class="pv">${art(i)}</span>`
      + `<span class="dl"><i>售价</i><b>${money(price(i, s))}</b></span><span class="dl"><i>${park ? '门票' : '过路费'}</i><b>${money(ZB.toll(b, i))}</b></span>`
      + `<span class="who">${badge(p)}${SEATS[p].name}</span><span class="stamp">${mark || '已购入'}</span>`;
    document.body.appendChild(el);
    const W = el.offsetWidth, H = el.offsetHeight, vw = innerWidth, vh = innerHeight;
    const at = (x, y, k, extra) => `translate(${Math.round(x - W / 2)}px,${Math.round(y - H / 2)}px) scale(${k})${extra || ''}`;
    const mid = [vw / 2, Math.min(vh * 0.42, vh - H / 2 - 20)];
    const end = to ? [to.left + to.width / 2, to.top + to.height / 2] : mid;
    const dur = fast ? 1000 : duelView ? 2000 : 2400;
    // flip up from the stop with a bounce, wobble while the confetti flies, then dive into the buyer's chip
    const a = el.animate([
      { offset: 0, transform: at(from.left + from.width / 2, from.top + from.height / 2, 0.2, ' rotateY(180deg) rotate(-20deg)'), opacity: 0 },
      { offset: 0.16, transform: at(mid[0], mid[1] - 18, 1.16, ' rotateY(0deg) rotate(4deg)'), opacity: 1, easing: 'cubic-bezier(.2,.8,.3,1)' },
      { offset: 0.22, transform: at(mid[0], mid[1], 0.95, ' rotate(-3deg)'), opacity: 1 },
      { offset: 0.28, transform: at(mid[0], mid[1], 1.03, ' rotate(2deg)'), opacity: 1 },
      { offset: 0.34, transform: at(mid[0], mid[1], 1, ' rotate(0deg)'), opacity: 1 },
      { offset: 0.66, transform: at(mid[0], mid[1], 1, ' rotate(0deg)'), opacity: 1, easing: 'cubic-bezier(.55,0,.75,.1)' },
      { offset: 0.74, transform: at(mid[0], mid[1] + 10, 1.05, ' rotate(4deg)'), opacity: 1, easing: 'cubic-bezier(.5,0,.7,.4)' },
      { offset: 1, transform: at(end[0], end[1], 0.1, ' rotate(-25deg)'), opacity: 0.5 },
    ], { duration: dur, fill: 'forwards' });
    // the "bought" stamp lands just after the card settles
    const stamp = el.querySelector('.stamp');
    stamp.animate([{ opacity: 0, transform: 'rotate(-16deg) scale(2.6)' }, { opacity: 0, transform: 'rotate(-16deg) scale(2.6)', offset: 0.2 }, { opacity: 1, transform: 'rotate(-16deg) scale(.9)', offset: 0.27 }, { opacity: 1, transform: 'rotate(-16deg) scale(1)', offset: 0.31 }, { opacity: 1, transform: 'rotate(-16deg) scale(1)' }], { duration: dur, fill: 'forwards' });
    setTimeout(() => confetti(mid[0], mid[1], p), dur * 0.15);
    await new Promise((r) => { a.onfinish = r; a.oncancel = r; setTimeout(r, dur + 200); });
    el.remove();
    if (chips[p] && chips[p].animate) {
      chips[p].animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12) rotate(-2deg)' }, { transform: 'scale(.97)' }, { transform: 'scale(1)' }], { duration: 450, easing: 'ease-out' });
      const r = chips[p].getBoundingClientRect();
      confetti(r.left + r.width / 2, r.top + r.height / 2, p, 18, 0.45);
    }
  }

  // Paper confetti and curled streamers that burst from a point and drift down, in the buyer's colour and festive ones.
  const PARTY = ['#ffc928', '#ff5d73', '#37b6e6', '#5fd08a', '#b98cff', '#ff8f3d'];
  function confetti(x, y, p, n, power) {
    if (reduced) return;
    n = n || (fast ? 45 : 90);
    power = power || 1;
    const own = getComputedStyle(document.documentElement).getPropertyValue(`--p${p}`).trim() || '#ffc928';
    const box = document.createElement('div');
    box.className = 'confetti';
    box.setAttribute('aria-hidden', 'true');
    document.body.appendChild(box);
    let longest = 0;
    for (let k = 0; k < n; k++) {
      const bit = document.createElement('i'), streamer = k % 6 === 0;
      bit.className = streamer ? 'streamer' : k % 3 === 0 ? 'dot' : '';
      bit.style.background = k % 4 === 0 ? own : PARTY[k % PARTY.length];
      if (streamer) bit.style.color = bit.style.background;
      box.appendChild(bit);
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.5, sp = (70 + Math.random() * 150) * power;
      const dx = Math.cos(ang) * sp, dy = Math.sin(ang) * sp, fall = (220 + Math.random() * 300) * power;
      const spin = (Math.random() - 0.5) * 1440, flip = 360 + Math.random() * 1080, d = (fast ? 1100 : 1900) + Math.random() * 1000;
      longest = Math.max(longest, d);
      bit.animate([
        { transform: `translate(${x}px,${y}px) rotate(0deg) rotateX(0deg) scale(.4)`, opacity: 1 },
        { transform: `translate(${x + dx}px,${y + dy}px) rotate(${spin * 0.3}deg) rotateX(${flip * 0.3}deg) scale(1)`, opacity: 1, offset: 0.22, easing: 'cubic-bezier(.4,0,.7,1)' },
        { transform: `translate(${x + dx * 1.15}px,${y + dy + fall * 0.6}px) rotate(${spin * 0.75}deg) rotateX(${flip * 0.75}deg) scale(1)`, opacity: 1, offset: 0.75 },
        { transform: `translate(${x + dx * 1.25 + (Math.random() - 0.5) * 60}px,${y + dy + fall}px) rotate(${spin}deg) rotateX(${flip}deg) scale(1)`, opacity: 0 },
      ], { duration: d, easing: 'linear', fill: 'forwards' });
    }
    setTimeout(() => box.remove(), longest + 100);
  }

  async function rollOne(v) {
    const dur = reduced ? 0 : fast ? 360 : 800;
    diceEl.style.setProperty('--dur', dur + 'ms');
    setDie(0, v, reduced ? null : [2, -1]);
    if (!reduced) { dws[0].classList.remove('toss'); void dws[0].offsetWidth; dws[0].classList.add('toss'); }
    await raw(dur);
    await pause(300);
  }

  async function walk(p, path) {
    if (reduced || !path.length) return;
    const t = toks[p], body = bodies[p], step = fast ? 70 : 140;
    let from = view.pos[p];
    t.classList.add('moving');
    for (const i of path) {
      // step across at the height of the taller of the two stops, so the piece never cuts through one
      t.style.setProperty('--z', rise(Math.max(view.level[from], view.level[i])));
      putTok(p, i, 0, 1);
      jump(p, 0.75, step, 0.5);
      await raw(step);
      from = i;
    }
    t.style.setProperty('--z', rise(view.level[from]));
    if (body.animate) body.animate([{ transform: 'scale(1.08,.86)' }, { transform: 'scale(1)' }], { duration: 170, easing: 'ease-out' });
    t.classList.remove('moving');
  }

  async function hop(p, to) {
    if (reduced) return;
    const t = toks[p];
    t.classList.add('fly');
    t.style.setProperty('--z', rise(view.level[to]));
    putTok(p, to, 0, 1);
    jump(p, 3.6, 650, 0.45);
    await raw(670);
    t.classList.remove('fly');
  }

  // ------------------------------------------------------------------ replaying what the engine did
  // ------------------------------------------------------------------ money on the move
  // How long the game waits for a money effect, by size (SPEC §6): small ones are quick, big ones get their moment.
  const budget = (amt) => (amt >= 300 ? 1900 : amt >= 100 ? 1350 : 850);
  const multTag = (e) => (e.m > 1 ? e.m : 0); // the multiplier the player chose; the final ×2 is named separately
  // （x3 · 决胜 ×1.5 · 含逆袭 +$300）: what made an amount bigger, in words
  const tagOf = (e, more) => { const t = [e.m > 1 ? 'x' + e.m : '', e.x > 1 ? `决胜 ×${e.x}` : '', more || ''].filter(Boolean); return t.length ? `（${t.join(' · ')}）` : ''; };
  const labelX = (lab, e) => (e.x > 1 ? `${lab} · 决胜 ×${e.x}` : lab);
  // a gain: the number pops over the player's piece and the bills fly from `from` into their panel
  async function gainFx(p, amt, s, o) {
    o = o || {};
    if (!(amt > 0)) { if (s) render(s); return; }
    const tone = o.tone || (amt >= 300 ? 'gold' : 'gain');
    const n = fx('bigNumber', amt, { at: o.at || pieceAt(p), tone, mult: o.m || undefined, label: o.label, size: o.size });
    const c = fx('cashBurst', o.from || o.at || pieceAt(p), chips[p], { tone: 'gain', amount: amt, count: Math.min(16, 3 + Math.round(amt / 45)) });
    await raw(reduced ? 0 : fast ? 140 : 320);
    if (s) render(s);
    await upTo(Promise.all([n, c]), budget(amt));
  }
  // a payment: the number drops over the payer's piece and the bills leave their panel for `to`
  async function payFx(p, amt, toEl, s, o) {
    o = o || {};
    if (!(amt > 0)) { if (s) render(s); return; }
    const n = fx('bigNumber', amt, { at: pieceAt(p), tone: 'loss', mult: o.m || undefined, label: o.label, size: o.size });
    const c = fx('cashBurst', chips[p], toEl, { tone: 'loss', amount: amt, count: Math.min(16, 3 + Math.round(amt / 45)) });
    if (amt >= 300) fx('shake', amt >= 600 ? 2 : 1);
    await raw(reduced ? 0 : fast ? 140 : 320);
    if (s) render(s);
    await upTo(Promise.all([n, c]), budget(amt));
  }
  const potEl = () => tops[15];
  // a point just above a piece (the token element itself is a 0×0 anchor)
  function pieceAt(p) {
    const b = bodies[p] && bodies[p].getBoundingClientRect();
    if (b && (b.width || b.height)) return { x: b.left + b.width / 2, y: b.top + b.height * 0.3 };
    return chips[p] || null;
  }
  const toEl = (to) => (typeof to === 'number' ? chips[to] : potEl());
  // a modal reward for the person who gets it on this device, a quick automatic one for everyone else
  // A reward screen is for the person who won it, on their own device; anyone else gets a small named toast.
  // The modal is awaited to the end (overlay gone), so nothing that follows plays underneath it.
  const hotseat = () => !!(st && !net.on && st.players.filter((q) => !q.ai).length > 1);
  function rewardFx(p, o, toast) {
    if (decider(p) === 'me') {
      const ribbon = o.ribbon && hotseat() ? `${SEATS[p].name} · ${o.ribbon}` : o.ribbon;
      return upTo(fx('reward', Object.assign({ button: '收取', auto: fast ? 2500 : 6000, to: chips[p] }, o, { ribbon })), 15000);
    }
    return upTo(fx('toast', Object.assign({ title: o.title, items: o.items, tone: p ? 'blue' : 'red', who: { name: SEATS[p].name, color: `var(--p${p})` } }, toast || {})), 1500);
  }

  // ------------------------------------------------------------------ stats for the victory screen
  function newStats(n) { return Array.from({ length: n }, () => ({ tollIn: 0, tollOut: 0, best: 0, bounty: 0, raid: 0, buyout: 0, laps: 0, mult: 1, cards: 0, buys: 0, pot: 0 })); }
  function track(e) {
    if (!stats || !st) return;
    const z = stats[e.p], add = (q, k, v) => { if (stats[q]) stats[q][k] += v; };
    if (!z && e.t !== 'pay') return;
    switch (e.t) {
      case 'pay': if (e.why === 'toll') { add(e.p, 'tollOut', e.amt); add(e.to, 'tollIn', e.amt); if (stats[e.to]) stats[e.to].best = Math.max(stats[e.to].best, e.amt); } break;
      case 'gain': case 'pot': z.best = Math.max(z.best, e.amt); if (e.t === 'pot') z.pot += e.amt; break;
      case 'lap': z.laps++; z.best = Math.max(z.best, e.amt || 0); break;
      case 'bounty': z.bounty++; z.best = Math.max(z.best, (e.prize && e.prize.cash) || 0); break;
      case 'raid-miss': case 'cashout': z.best = Math.max(z.best, e.amt || 0); break;
      case 'raid': z.raid++; break;
      case 'buyout': z.buyout++; break;
      case 'mult': z.mult = Math.max(z.mult, e.m); break;
      case 'card': z.cards++; break;
      case 'buy': z.buys++; break;
    }
  }

  async function show(e) {
    const s = e.s, p = e.p;
    track(e);
    switch (e.t) {
      case 'turn': {
        if (isDuel() && p === st.cur) comeback[p] = comeback[p] && cameBack(s, p);
        const newRound = isDuel() && s.round !== shownRound && !s.final;
        shownRound = s.round;
        render(s); setRound(s); here(-1); signTurn(p, false, s);
        if (newRound && s.round > 1) {
          // each round the counter pops; a small banner only every fifth round
          fx('pulse', $('vs'));
          if (s.round % 5 === 0) await upTo(fx('banner', `第 ${s.round} 回合`, { tone: 'blue', sub: `共 ${st.rounds} 回合`, ms: 900 }), 600);
        }
        if (decider(p) !== 'me') { wait(p); await pause(300); } else {
          buttons([]);
          // two people on one screen: say clearly whose turn it is
          if (isDuel() && st.players.every((q) => !q.ai) && !net.on) await upTo(fx('banner', `轮到${SEATS[p].name}`, { tone: p ? 'blue' : 'red', ms: 900 }), 1000);
        }
        break;
      }
      case 'skip': {
        const why = skipWhy[p] === 'stuck' ? '护照还在补办' : skipWhy[p] === 'snow' ? '还困在暴风雪里' : '要停一回合';
        signSpace(s.pos[p], s, `${who(p)} ${why}，这回合走不了。`);
        say(`${who(p)} ${why}，这回合走不了。`);
        skipWhy[p] = '';
        await pause(1100);
        break;
      }
      case 'mult': {
        render(s);
        lastMult[p] = e.m || 1; lastCost[p] = e.cost || 0;
        if (!(e.m > 1)) break;
        const tone = e.m >= 5 ? 'purple' : e.m >= 3 ? 'red' : 'gold';
        fx('sfx', 'bonus');
        const big = e.m >= 5 || (e.m >= 3 && decider(p) === 'me' && !multShown[p]);
        if (big) multShown[p] = true;
        // the dice start at once; the banner (when there is one) runs alongside, never holding them more than 0.4 s
        if (big) { fx('banner', `x${e.m} 倍率!`, { tone, sub: '这一步收到和付出的钱都乘上倍率', ms: 1100 }); await pause(400); }
        else { fx('pulse', diceEl); multBadge(e.m); }
        break;
      }
      case 'energy':
        render(s);
        if (e.why === 'comeback') {
          const lapX = st.comebackLap ? `经过起点多领 ${money(st.comebackLap)}` : '经过起点多领旅费';
          if (!comeback[p]) say(`${who(p)} 落后中，逆袭加成开始：${e.amt > 0 ? `每回合多得 ${e.amt} 点能量，` : ''}${lapX}。`);
          // the banner once per stretch of being behind, not every turn
          if (!comeback[p]) await upTo(fx('banner', '逆袭!', { tone: 'blue', sub: `${SEATS[p].name}${e.amt > 0 ? ` 多得 ${e.amt} 点能量，` : ' '}${lapX}`, ms: 1100 }), 1200);
          comeback[p] = true;
        } else if (e.why === 'card') { say(`${who(p)} 得到 ${e.amt} 点能量。`); fx('pulse', chips[p]); await pause(450); }
        break;
      case 'dice': {
        await rollDice(e.d);
        const dbl = e.d[0] === e.d[1], sum = e.d[0] + e.d[1];
        const lm = isDuel() ? lastMult[p] || 1 : 1;
        say(`${who(p)} ${lm > 1 ? `开 <b>x${lm}</b>${lastCost[p] ? `（⚡${lastCost[p]}）` : ''}` : ''}掷出 ${e.d[0]} 和 ${e.d[1]}${dbl ? '，对子' : ''}。`);
        if (dbl && decider(p) === 'me') await upTo(fx('banner', '对子!', { tone: 'gold', sub: '走完还能再掷一次', ms: 900 }), 600);
        else if (sum >= 11 && isDuel()) fx('pulse', diceEl);
        break;
      }
      case 'move':
        await walk(p, e.path);
        render(s); here(e.to); signSpace(e.to, s);
        await pause(300);
        break;
      case 'jump':
        await hop(p, e.to);
        render(s); here(e.to); signSpace(e.to, s);
        say(e.why === 'fly' ? `${who(p)} 搭火箭飞到${label(e.to)}。` : `${who(p)} 被送到阿拉斯加。`);
        await pause(450);
        break;
      case 'lap':
        say(`${who(p)} 经过起点，领到旅费 ${money(e.amt)}${tagOf(e, e.cb ? `含逆袭 +${money(e.cb)}` : '')}。`);
        await gainFx(p, e.amt, s, { from: tops[0], label: labelX('起点旅费', e), m: multTag(e) });
        break;
      case 'buy':
        render(s); pop(e.i);
        signSpace(e.i, s, `${who(p)} 买下了这里。`);
        say(`${who(p)} 花 ${money(e.amt)} 买下${label(e.i)}。`);
        fx('sfx', 'cash');
        await deed(p, e.i, s);
        await pause(200);
        break;
      case 'pass':
        render(s);
        say(`${who(p)} 没有买${label(e.i)}。`);
        await pause(380);
        break;
      case 'poor':
        signSpace(e.i, s, `${who(p)} 的钱不够，买不起这里。`);
        say(`${who(p)} 买不起${label(e.i)}。`);
        await pause(850);
        break;
      case 'up':
        render(s); pop(e.i);
        signSpace(e.i, s, e.free ? `市政府出钱，这里升级成了${LEVELS[e.lv]}。` : `${who(p)} 把这里升级成了${LEVELS[e.lv]}。`);
        say(e.free ? `${label(e.i)}免费升级成${LEVELS[e.lv]}。` : `${who(p)} ${e.pass ? '路过时' : ''}把${label(e.i)}升级成${LEVELS[e.lv]}。`);
        fx('impact', tops[e.i], { kind: 'build', tone: 'gold' });
        if (e.lv >= 3) { fx('sfx', 'fanfare'); const r = tops[e.i].getBoundingClientRect(); fx('fireworks', r.left + r.width / 2, r.top, 2); await upTo(fx('banner', '城市地标!', { tone: 'gold', sub: `${label(e.i)}再也不能被收购`, ms: 1100 }), 1200); }
        else { fx('sfx', 'pop'); await pause(900); }
        break;
      case 'noup':
        render(s);
        say(`${who(p)} 路过${label(e.i)}，没有升级。`);
        await pause(300);
        break;
      case 'home':
        render(s);
        say(`${who(p)} 回到自己的${label(e.i)}。`);
        await pause(420);
        break;
      case 'pay': {
        const m = multTag(e);
        if (e.why === 'toll') {
          const fee = SPACES[e.i].t === 'park' ? '门票' : '过路费';
          const line = `${who(p)} 付给 ${who(e.to)} ${fee} ${money(e.amt)}${tagOf(e)}。`;
          signSpace(e.i, s, line); say(line);
          pop(e.i);
          await payFx(p, e.amt, chips[e.to], s, { label: labelX(e.react ? `${fee} · 加价` : fee, e), m, size: e.amt >= 600 ? 'xl' : undefined });
        } else if (e.why === 'gas') {
          const line = `${who(p)} 加油花了 ${money(e.amt)}${tagOf(e)}，进了旅行基金。`;
          signSpace(e.i, s, line); say(line);
          await payFx(p, e.amt, potEl(), s, { label: labelX('油钱', e), m });
        } else if (e.why === 'gift') {
          say(`${who(p)} 给了 ${who(e.to)} ${money(e.amt)}。`);
          await payFx(p, e.amt, toEl(e.to), s, { label: '红包', m });
        } else if (e.why === 'tax') {
          say(`${who(p)} 交了 ${money(e.amt)} 税。`);
          await payFx(p, e.amt, potEl(), s, { label: '税', m });
        } else if (e.why === 'bet') render(s);
        else {
          say(`${who(p)} 付了 ${money(e.amt)}${tagOf(e)}。`);
          await payFx(p, e.amt, toEl(e.to), s, { label: e.why === 'card' || e.why === 'fine' ? '罚款' : '', m });
        }
        break;
      }
      case 'gain': {
        const m = multTag(e), lab = { quiz: '答对了', hilo: '猜大小', pot: '半个基金', noup: '补偿', raid: '拆迁补偿' }[e.why] || '奖金';
        if (e.why === 'noup') say(`${who(p)} 没有能升级的城市，改领 ${money(e.amt)}。`);
        else if (e.why === 'pot') say(`${who(p)} 领走一半旅行基金 ${money(e.amt)}。`);
        else if (!e.why || e.why === 'card') say(`${who(p)} 得到 ${money(e.amt)}${tagOf(e)}。`);
        if (e.amt >= 300 && decider(p) === 'me' && !fast) {
          render(s);
          await rewardFx(p, { ribbon: '大丰收', title: `${lab} ${money(e.amt)}`, items: [{ kind: 'cash', amount: e.amt, label: m ? `x${m} 倍率` : lab }] });
        } else await gainFx(p, e.amt, s, { label: labelX(lab, e), m, from: e.why === 'pot' ? potEl() : undefined });
        break;
      }
      case 'card': {
        const d = DECK[e.deck], c = d.cards[e.c];
        const facts = c.k === 'choice' ? c.o.map((o) => `<span><b>${duelWords(o.b)}</b>：${duelWords(plain(o.x))}</span>`).join('') : `<span>${cardEffect(c)}</span>`;
        setSign({ kind: d.kind, g: d.g, tab: d.tab, title: duelWords(c.n), text: duelWords(c.x), facts, pic: s.pos[p] });
        say(`${who(p)} 抽到${d.tab}卡“${duelWords(c.n)}”：${plain(cardEffect(c))}。`);
        fx('sfx', 'card');
        const good = ['gain', 'each+', 'bonus', 'steal', 'up', 'shield', 'fun', 'move', 'raid', 'energy'].indexOf(c.k) >= 0;
        const money1 = ['gain', 'pay', 'each+', 'each-', 'steal', 'prop', 'bonus', 'tax', 'gamble'].indexOf(c.k) >= 0;
        const amt = c.a > 0 && ['gain', 'pay', 'each+', 'each-', 'steal'].indexOf(c.k) >= 0 ? c.a * (s.mult > 1 ? s.mult : 1) : undefined;
        const rev = fx('cardReveal', { tab: d.tab, title: duelWords(c.n), text: duelWords(c.x), amount: amt, mult: money1 && s.mult > 1 ? s.mult : undefined, tone: e.deck === 'fate' ? (good ? 'gain' : 'loss') : 'gain', art: art(s.pos[p]), sub: plain(cardEffect(c)) });
        await upTo(rev, c.k === 'choice' ? 1500 : decider(p) === 'me' ? 2300 : 1800);
        await pause(150);
        break;
      }
      case 'pick': {
        const d = DECK[e.deck], c = d.cards[e.c], o = c.o[e.o];
        setSign({ kind: d.kind, g: d.g, tab: d.tab, title: duelWords(c.n), text: duelWords(o.x), pic: s.pos[p] });
        say(`${who(p)} 选了“${duelWords(o.b)}”。`);
        await pause(700);
        break;
      }
      case 'gamble':
        await rollOne(e.d);
        say(`${who(p)} 掷出 ${e.d} 点，${e.ok ? `赢了 ${money(e.amt)}` : `输了 ${money(e.amt)}`}。`);
        fx('sfx', e.ok ? 'win' : 'lose');
        await pause(400);
        break;
      case 'stuck':
        render(s);
        if (!e.fine) skipWhy[p] = 'stuck';
        say(e.fine ? `${who(p)} 的护照过期了，决胜时刻不停回合，改罚 ${money(e.fine)} 进旅行基金。` : `${who(p)} 的护照过期了，下一回合走不了。`);
        await pause(800);
        break;
      case 'swap':
        await Promise.all([hop(p, e.to), hop(e.with, e.from)]);
        render(s); here(e.to);
        say(`${who(p)} 和 ${who(e.with)} 交换了位置。`);
        await pause(600);
        break;
      case 'storm':
        fx('impact', tops[e.i], { kind: 'raid', tone: 'loss' }); fx('shake', 1);
        render(s); pop(e.i);
        signSpace(e.i, s, `龙卷风刮掉了这里的一层，现在是${LEVELS[e.lv]}。`);
        say(`龙卷风刮掉了${label(e.i)}的一层。`);
        await pause(1200);
        break;
      case 'calm':
        say('棋盘上还没有建筑，龙卷风什么也没刮走。');
        await pause(600);
        break;
      case 'shield': {
        const mine = decider(p) === 'me';
        say(isDuel() ? `${who(p)} 得到一个防护罩，能挡下一次过路费或拆迁。` : `${who(p)} 得到一张会员卡，下一次过路费全免。`);
        const r = fx('shieldReveal', { count: e.n || (s.shield && s.shield[p]) || 1, to: chips[p] });
        await raw(reduced ? 0 : 400);
        render(s);
        await upTo(r, mine ? 2600 : 1500);
        break;
      }
      case 'shield-use': {
        const line = isDuel() ? `${who(p)} 的防护罩挡下了 ${who(e.to)} 的 ${money(e.amt)} 过路费。` : `${who(p)} 出示会员卡，免付 ${who(e.to)} 的 ${money(e.amt)}。`;
        signSpace(e.i, s, line); say(line);
        bubble(e.i);
        fx('sfx', 'shield');
        fx('bigNumber', e.amt, { at: pieceAt(p), tone: 'gold', label: isDuel() ? '防护罩挡下' : '会员卡免单', size: 'm' });
        render(s);
        await pause(1100);
        break;
      }
      case 'none':
        say(`${who(p)} 什么也没得到。`);
        await pause(500);
        break;
      case 'fun':
        say(`${who(p)} 玩${GAMES[e.g]}。`);
        await pause(200);
        break;
      case 'wheel': await showWheel(e); break;
      case 'quiz': await showQuiz(e); break;
      case 'hilo': await showHilo(e); break;
      case 'stake':
        render(s);
        say(`${who(p)} 在维加斯下注 ${money(e.amt)}，玩猜大小。`);
        await pause(350);
        break;
      case 'nobet':
        say(`${who(p)} 没有下注。`);
        await pause(250);
        break;
      case 'cashout':
        render(s);
        say(e.amt > 0 ? `${who(p)} 猜大小收手，拿走 ${money(e.amt)}。` : `${who(p)} 没有猜就收手了。`);
        setGameResult(e.amt > 0 ? `收手，拿走 ${money(e.amt)}。` : '收手了。', e.amt > 0);
        await pause(800);
        closeGame();
        break;
      case 'pot': {
        const m = multTag(e);
        signSpace(s.pos[p], s, `${who(p)} 领走了旅行基金 ${money(e.amt)}${tagOf(e)}。`);
        say(`${who(p)} 在夏威夷领走旅行基金 ${money(e.amt)}${tagOf(e)}。`);
        if (e.amt <= 0) { render(s); await pause(600); break; }
        { const r = potEl().getBoundingClientRect(); fx('fireworks', r.left + r.width / 2, r.top, 3); }
        if (decider(p) === 'me' && !fast) {
          render(s);
          await rewardFx(p, { ribbon: '旅行基金', title: '夏威夷大奖', items: [{ kind: 'cash', amount: e.amt, label: m ? `x${m} 倍率` : '全部基金' }] });
        } else await gainFx(p, e.amt, s, { from: potEl(), tone: 'gold', label: labelX('旅行基金', e), m, size: 'xl' });
        break;
      }
      case 'potup':
        render(s);
        break;
      case 'snow':
        render(s);
        signSpace(s.pos[p], s, e.fine ? `暴风雪封路，决胜时刻不停回合，改罚 ${money(e.fine)} 进旅行基金。` : `暴风雪封路，${who(p)} 下一回合走不了。`);
        if (!e.fine) skipWhy[p] = 'snow';
        say(e.fine ? `${who(p)} 在阿拉斯加遇上暴风雪，罚 ${money(e.fine)} 进旅行基金。` : `${who(p)} 在阿拉斯加遇上暴风雪，要停一回合。`);
        fx('sfx', 'whoosh');
        await pause(1000);
        break;
      case 'stay':
        say(`${who(p)} 留在航天中心，哪儿也没去。`);
        await pause(400);
        break;
      case 'rest':
        say(`${who(p)} 正好停在起点。`);
        await pause(400);
        break;
      case 'again':
        render(s);
        say(`${who(p)} 掷出对子，再掷一次。`);
        await pause(300);
        break;
      case 'sell':
        render(s);
        say(e.lv < 0 ? `${who(p)} 卖掉${label(e.i)}，换回 ${money(e.amt)}。` : `${who(p)} 拆掉${label(e.i)}的一级，换回 ${money(e.amt)}。`);
        await pause(260);
        break;
      case 'due':
        say(`${who(p)} 付不起 ${money(e.amt)}。`);
        await pause(500);
        break;
      case 'bust': {
        render(s);
        const taker = typeof e.to === 'number' ? who(e.to) : '';
        setSign({ kind: 'plain', g: 'var(--paint)', title: `${SEATS[p].name}破产了`, pic: s.pos[p], badge: badge(p), grey: true,
          text: taker ? `还不起欠 ${taker} 的钱，全部产业都归 ${taker}。` : '还不起这笔钱，名下的产业全部收回。' });
        say(`${who(p)} 破产出局${taker ? `，产业全归 ${taker}` : ''}。`);
        fx('shake', 3); fx('sfx', 'lose');
        await upTo(fx('banner', '破产!', { tone: 'red', sub: `${SEATS[p].name}出局`, ms: 1400 }), 1500);
        await pause(500);
        // nobody left to wait for: let the computer players finish quickly
        if (!net.on && !st.players.some((q) => !q.ai && !q.out)) { autoFast = !fast; setFast(true); }
        break;
      }
      case 'note':
        say(`${who(p)} ${{ noprop: '名下没有产业，不用付钱', nobonus: '名下没有产业，没有分红', notax: '没有现金，不用交税', nopot: '赶上旅行基金是空的，什么也没拿到' }[e.x] || '什么也没发生'}。`);
        await pause(450);
        break;

      // ---- duel
      case 'bounty': {
        const z = prizeOf({ prize: e.prize }), m = { t: bountyText(e.id) };
        const card = bountiesEl.children[e.b];
        if (card) { card.style.setProperty('--pc', `var(--p${p})`); card.classList.add('won'); }
        say(`${who(p)} 完成悬赏“${m.t}”，领到 ${prizeText(z)}。`);
        fx('sfx', 'fanfare');
        const items = [];
        if (z.cash) items.push({ kind: 'cash', amount: z.cash, label: e.m > 1 ? `奖金 x${e.m}` : '奖金' });
        if (z.energy) items.push({ kind: 'energy', amount: z.energy, label: '能量' });
        if (z.shield) items.push({ kind: 'shield', amount: z.shield, label: '防护罩' });
        if (z.raid) items.push({ kind: 'html', html: `<span class="rw-raid">${SVG.raid}</span>`, label: '拆迁队' });
        if (card) { const r = card.getBoundingClientRect(); fx('fireworks', r.left + r.width / 2, r.top + r.height / 2, 1); }
        await rewardFx(p, { ribbon: decider(p) === 'me' && !hotseat() ? '你完成悬赏!' : '悬赏完成', title: m.t, items }, { title: `抢先完成「${m.t}」` });
        render(s);
        break;
      }
      case 'bounty-progress':
        render(s);
        break;
      case 'bounty-new':
        if (e.expired) {
          const old = bountiesEl.children[e.b];
          if (old && !reduced) { old.classList.add('expired'); await pause(450); }
          say(`悬赏“${bountyText((old && old.dataset.id) || '')}”没人完成，换成“${bountyText(e.id)}”。`);
        }
        renderBounties(s, e.b);
        fx('sfx', 'card');
        await pause(350);
        break;
      case 'raid': {
        here(e.i); pop(e.i);
        const lost = e.lv < 0;
        say(lost ? `${who(p)} 的拆迁队把 ${who(e.o)} 的${label(e.i)}夷为平地，地契回到银行。` : `${who(p)} 的拆迁队拆掉了 ${who(e.o)} 的${label(e.i)}一层，现在是${LEVELS[e.lv]}。`);
        // the banner first, all the way out, then the hit where it can be seen
        await upTo(fx('banner', '拆迁队!', { tone: 'red', sub: `目标：${label(e.i)}`, ms: 450 }), 1400);
        fx('sfx', 'boom');
        const hit = fx('impact', tops[e.i], { kind: 'raid', tone: 'loss' });
        fx('shake', lost ? 3 : 2);
        cells[e.i].classList.add('razed');
        await raw(reduced ? 0 : 260);
        render(s);
        signSpace(e.i, s, lost ? `拆迁队把这里夷为平地，地契回到银行。` : `拆迁队拆掉一层，现在是${LEVELS[e.lv]}。`);
        await upTo(hit, 1100);
        setTimeout(() => cells[e.i].classList.remove('razed'), 600);
        break;
      }
      case 'raid-block':
        here(e.i);
        say(`${who(e.o)} 的防护罩挡住了 ${who(p)} 的拆迁队，${label(e.i)}安然无恙。`);
        await upTo(fx('banner', '拆迁队!', { tone: 'red', sub: `目标：${label(e.i)}`, ms: 450 }), 1400);
        bubble(e.i);
        fx('sfx', 'shield');
        render(s);
        signSpace(e.i, s, `${who(e.o)} 的防护罩挡住了拆迁队。`);
        await pause(1300);
        break;
      case 'react':
        say(`${who(p)} 花能量<b>加价</b>！这次过路费涨到 ${money(e.amt)}。`);
        here(e.i); pop(e.i); render(s);
        fx('sfx', 'alarm');
        await upTo(fx('banner', '加价!', { tone: 'red', sub: `${label(e.i)}的过路费涨到 ${money(e.amt)}`, ms: 900 }), 700);
        break;
      case 'noreact':
        render(s);
        break;
      case 'raid-call':
        say(`${who(p)} 不飞了，叫来拆迁队！`);
        fx('sfx', 'alarm');
        await upTo(fx('banner', '叫拆迁队!', { tone: 'red', sub: `${SEATS[p].name}要拆对手一座城市`, ms: 800 }), 850);
        break;
      case 'raid-miss':
        say(`${who(p)} 叫来拆迁队，可对手没有城市可拆，改领 ${money(e.amt)}。`);
        await gainFx(p, e.amt, s, { label: '拆迁补偿', m: s.mult > 1 ? s.mult : 0 });
        break;
      case 'buyout': {
        say(`${who(p)} 花 ${money(e.amt)} 从 ${who(e.from)} 手里强行收购了${label(e.i)}。`);
        signSpace(e.i, s, `${who(p)} 强行收购了这里。`);
        fx('sfx', 'cash');
        await payFx(p, e.amt, chips[e.from], null, { label: '强行收购', size: 'l' });
        render(s); pop(e.i);
        await deed(p, e.i, s, '收购');
        break;
      }
      case 'nobuyout':
        say(`${who(p)} 没有收购${label(e.i)}。`);
        await pause(300);
        break;
      case 'final':
        render(s); setRound(s);
        const nf = Math.max(1, (st.rounds || 0) - (s.finalFrom || st.finalFrom || st.rounds) + 1);
        say(`<b>决胜时刻</b>：最后 ${nf} 回合，过路费 ×${FT()}，起点旅费 ×${FL()}，开放 x5 倍率。`);
        fx('sfx', 'alarm'); fx('flash', '#ff5a3c');
        await upTo(fx('banner', '决胜时刻', { tone: 'red', sub: `最后 ${nf} 回合 · 过路费 ×${FT()} · x5 倍率开放`, ms: 2600 }), 3000);
        break;
      case 'over':
        render(s);
        if (e.why === 'monopoly') {
          const regs = (e.regions || (st.over && st.over.regions) || []).map((g) => REGIONS[g] ? REGIONS[g].n : g).join('、');
          const w = e.rank && e.rank[0] ? e.rank[0].p : st.cur;
          say(`${who(w)} 垄断了${regs}，直接获胜！`);
          fx('sfx', 'fanfare');
          await upTo(fx('banner', '垄断!', { tone: 'gold', sub: regs, ms: 2200 }), 2400);
        }
        await pause(400);
        break;
    }
  }

  // a small xN badge that sits by the dice for the move
  function multBadge(m) {
    let b = diceEl.querySelector('.mbadge');
    if (!b) { b = document.createElement('span'); b.className = 'mbadge'; diceEl.appendChild(b); }
    b.textContent = 'x' + m;
    b.dataset.m = m;
    b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
  }
  // a shield bubble flashes over a stop
  function bubble(i) {
    if (reduced) return;
    const c = cells[i];
    c.classList.remove('shielded'); void c.offsetWidth; c.classList.add('shielded');
    setTimeout(() => c.classList.remove('shielded'), 1400);
  }

  async function playEvents(evs) {
    const id = run;
    busy = true;
    waitSeq++;
    stopClock();
    clearForecast();
    // a fund-raising sheet that is no longer needed goes away (the sale may have been made on another device)
    if (!sheet.hidden && sheetBody.querySelector('[data-sell]') && !(st.wait && st.wait.k === 'raise')) closeSheet();
    for (const e of evs) {
      if (id !== run) return;
      // one event that fails to draw must never freeze the game: report it and carry on
      curEv = e && e.t; curAt = Date.now();
      try { await show(e); } catch (err) { try { console.error('show ' + (e && e.t), err); } catch (x) { /* fine */ } if (e && e.s) { try { render(e.s); } catch (x) { /* fine */ } } }
    }
    if (id !== run) return;
    busy = false;
    if (net.newHost && amHost()) { net.newHost = false; say('你现在是房主，由你的设备接着运行这一局。'); }
    save();
    if (net.on && net.queue.length) pump(); else step();
  }

  function wait(p) {
    btns.classList.remove('pad');
    btns.innerHTML = `<span class="wait" style="--pc:var(--p${p})">${SEATS[p].name}行动中<span class="dots"><i></i><i></i><i></i></span></span>`;
  }

  // ------------------------------------------------------------------ the decision clock (duel): 25 s, then the computer decides
  const DECIDE_MS = 25000;
  const clock = { timer: 0, tick: 0, end: 0, ring: null, el: null, last: 0 };
  function stopClock() {
    clearTimeout(clock.timer); clearInterval(clock.tick);
    if (clock.ring) { try { clock.ring.stop(); } catch (err) { /* gone */ } }
    if (clock.el) { clock.el.classList.remove('clocked', 'hurry'); clock.el.removeAttribute('data-left'); if (clock.el.classList.contains('tclock')) clock.el.remove(); }
    clock.ring = null; clock.el = null; clock.end = 0; clock.key = '';
  }
  // the ring goes round whatever is the main control right now (it moves when the buttons are redrawn)
  function clockTarget() {
    if (!sheet.hidden && sheet.dataset.modal) {
      let pre = null;
      if (st && st.wait && st.wait.k === 'raise') { try { const a = timeoutAct(st); if (a && a.i != null) pre = sheetBody.querySelector(`[data-sell="${a.i}"]`); } catch (err) { pre = null; } }
      const b = pre || sheetBody.querySelector('.btn.main:not(:disabled)') || sheetBody.querySelector('.btn:not(:disabled)');
      if (b) return b;
    }
    return btns.querySelector('.go') || btns.querySelector('.btn.main') || btns.querySelector('.btn') || btns.querySelector('.wait');
  }
  function clockAttach() {
    if (!clock.end) return;
    if (!sheet.hidden && !sheet.dataset.modal) return; // not over a menu or the rules
    let el = clockTarget();
    // a wide button gets a small round clock in its corner; the round GO wears the ring itself
    if (el && !el.classList.contains('go')) {
      let t = el.querySelector(':scope > .tclock');
      if (!t) { t = document.createElement('span'); t.className = 'tclock'; t.setAttribute('aria-hidden', 'true'); el.appendChild(t); }
      el = t;
    }
    if (!el || el === clock.el) return;
    if (clock.ring) { try { clock.ring.stop(); } catch (err) { /* gone */ } }
    if (clock.el) clock.el.classList.remove('clocked', 'hurry');
    clock.el = el;
    el.classList.add('clocked');
    const left = Math.max(0, clock.end - Date.now());
    if (el.classList.contains('tclock')) el.dataset.left = Math.ceil(left / 1000);
    clock.ring = fx('ring', el, left) || null;
    if (clock.ring && clock.ring.set) { try { clock.ring.set(left / (clock.total || DECIDE_MS)); } catch (err) { /* fine */ } }
  }
  const HOST_GRACE = 20000, ABSENT_GRACE = 10000, REACT_MS = 5000;
  const reactMs = () => (hotseat() ? 8000 : REACT_MS); // on one screen the phone has to change hands first
  let waitSeq = 0; // counts replays on this device: a wait is the same wait until the next replay
  const clockKey = (w) => waitSeq + ':' + w.k + ':' + w.p;
  function startClock(onTimeout, ms, enforceMs, key, force) {
    // the same decision keeps its clock (a redraw, someone joining the room): it never starts over
    if (key && clock.key === key && clock.end && !force) { clockAttach(); return; }
    stopClock();
    clock.key = key || '';
    ms = ms || DECIDE_MS;
    clock.end = Date.now() + ms;
    clock.total = ms;
    clock.last = 99;
    clockAttach();
    clock.tick = setInterval(() => {
      const left = clock.end - Date.now(), sec = Math.ceil(left / 1000);
      if (!clock.el || !clock.el.isConnected) { clock.el = null; clockAttach(); }
      if (clock.ring && clock.ring.set) { try { clock.ring.set(Math.max(0, left) / (clock.total || DECIDE_MS)); } catch (err) { /* fine */ } }
      if (clock.el && (sec <= 10 || clock.el.classList.contains('tclock'))) { clock.el.dataset.left = Math.max(0, sec); clock.el.classList.toggle('hurry', sec <= 5); }
      clock.last = sec;
    }, 200);
    if (enforceMs !== 0) clock.timer = setTimeout(() => { stopClock(); onTimeout(); }, enforceMs || ms);
    else clock.timer = setTimeout(() => { clearInterval(clock.tick); if (clock.el) clock.el.dataset.left = 0; }, ms);
  }

  // Decide what happens next: a person's prompt, or a computer move.
  function step() {
    if (st.over) { showOver(); return; }
    const w = st.wait;
    if (!w) {
      if (net.on && !amHost()) return; // the host starts the next turn
      const evs = ZB.begin(st);
      if (net.on) broadcast(evs);
      playEvents(evs);
      return;
    }
    const d = decider(w.p);
    if (d === 'away') {
      // someone else's decision, on their own device (or a seat that just dropped out, kept for a short grace)
      wait(w.p);
      const game = w.k === 'wheel' || w.k === 'quiz' || w.k === 'hilo';
      if (game && !fast) gameView(w, false);
      if (w.k === 'pick') showChoice(w);
      if (isDuel()) { awayPreview(w); hostClock(w); }
      if (amHost()) drain();
      return;
    }
    if (d === 'ai') {
      const id = run;
      wait(w.p);
      const game = w.k === 'wheel' || w.k === 'quiz' || w.k === 'hilo';
      if (game && !fast) gameView(w, false);
      if (w.k === 'pick') showChoice(w);
      const a = ZB.ai(st);
      // in a duel the computer's choices are shown before they land: its multiplier, its raid target, its buyout
      const ms = isDuel() && !fast ? aiPreview(w, a) : 0;
      setTimeout(() => { if (id === run && st && st.wait === w) dispatch(a, true); }, ms || (fast ? 200 : w.k === 'roll' ? 350 : game ? 1300 : w.k === 'pick' ? 1100 : 650));
    } else ask(w);
  }

  // Online duel clock for a decision made on another device. Everyone shows a 25 s ring. The deciding device plays the
  // timeout itself; the host is the backstop. Its deadline counts from the moment the guest reports that its prompt is
  // on screen ('seen'), so replay lag never eats into the guest's time; before that it allows a long grace, and a
  // seat whose player has dropped out gets a short one.
  function hostClock(w, force) {
    const key = clockKey(w), seat = net.seats && net.seats[w.p];
    let enforce = 0;
    if (amHost()) {
      const seen = net.seen && net.seen.seq === net.seq ? net.seen.at : 0;
      enforce = seen ? Math.max(1000, seen + DECIDE_MS + 2500 - Date.now())
        : seat && seat.cid && !present(seat.cid) ? ABSENT_GRACE : DECIDE_MS + HOST_GRACE;
    }
    const id = run, at = net.seq;
    startClock(() => {
      if (id !== run || busy || !st || !st.wait || !amHost() || net.seq !== at) return;
      // the seat has been gone long enough that the computer now plays it: let it
      if (decider(st.wait.p) === 'ai') { step(); return; }
      if (decider(st.wait.p) !== 'away') return;
      const p = st.wait.p;
      say(`${who(p)} 超时，电脑代为决定。`);
      const evs = ZB.act(st, timeoutAct(st));
      broadcast(evs, false, { timeout: p });
      playEvents(evs);
    }, w.k === 'react' ? REACT_MS : DECIDE_MS, enforce && w.k === 'react' ? Math.min(enforce, REACT_MS + 2500) : enforce, key, !!force);
  }

  // `auto`: the computer's own move or a timeout. Anything else is a tap on this device, and only counts when this
  // device makes the current decision.
  function dispatch(a, auto, timedOut) {
    if (busy || !st || st.over || !st.wait) return;
    const p = st.wait.p;
    if (!auto && decider(p) !== 'me') return;
    if (st.wait.k === 'roll') rollM = 1;
    clearForecast();
    if (net.on && !amHost()) {
      // a guest's move goes to the host, who applies it and sends everyone what happened
      if (decider(p) !== 'me') return;
      endPick();
      stopClock();
      wait(p);
      send({ t: 'act', a: timedOut ? Object.assign({ auto: true }, a) : a, seq: net.seq });
      return;
    }
    endPick();
    stopClock();
    if (decider(p) !== 'me') wait(p); else buttons([]);
    const evs = ZB.act(st, a);
    if (net.on) broadcast(evs, false, timedOut ? { timeout: p } : null);
    playEvents(evs);
  }

  // what a timeout plays: the computer's choice, but never gambling the absent player's energy or cash
  function timeoutAct(st) {
    const w = st.wait, a = ZB.ai(st);
    if (!w || !a) return a;
    if (w.k === 'roll') return { type: 'roll', m: 1 };
    if (w.k === 'buyout' || w.k === 'bet' || w.k === 'react') return { type: w.k, yes: false };
    return a;
  }
  const MULT_COST = (ZB.DUEL && ZB.DUEL.multCost) || { 1: 0, 2: 2, 3: 4, 5: 7 };
  let rollM = 1;
  function ask(w) {
    const p = w.p, s = view;
    if (w.k === 'roll') {
      signTurn(p, !!w.again, s);
      if (isDuel() && lastRollOf(p) && !lastShown[p]) { lastShown[p] = true; fx('banner', '最后一掷!', { tone: 'red', sub: `${SEATS[p].name}的最后一次掷骰`, ms: 1500, pulse: true }); }
      if (isDuel()) launchPad(w);
      else buttons([{ t: w.again ? '再掷一次' : '掷骰子', main: true, cta: true, go: () => dispatch({ type: 'roll' }) }]);
    } else if (w.k === 'buy') {
      signSpace(w.i, s, winsWith(s, p, w.i) ? `<b class="win">买下这里就垄断获胜!</b> ${SPACES[w.i].d}` : undefined);
      buttons([
        { t: `买下 <b>${money(price(w.i, s))}</b>`, main: true, go: () => dispatch({ type: 'buy', yes: true }) },
        { t: '不买', go: () => dispatch({ type: 'buy', yes: false }) },
      ]);
    } else if (w.k === 'up') {
      const sp = SPACES[w.i], lv = s.level[w.i], k = ZB.countRegion({ owner: s.owner }, p, sp.g);
      here(w.i);
      signSpace(w.i, s, `${w.pass ? '路过自己的地盘，可以顺手升级。' : ''}升级成${LEVELS[lv + 1]}，过路费从 ${money(ZB.cityToll(sp.p, lv, k, s))} 涨到 ${money(ZB.cityToll(sp.p, lv + 1, k, s))}。${isDuel() && lv + 1 >= 3 ? '城市地标不会被强行收购。' : ''}`);
      buttons([
        { t: `升级 <b>${money(w.cost)}</b>`, main: true, go: () => dispatch({ type: 'up', yes: true }) },
        { t: '先不升', go: () => dispatch({ type: 'up', yes: false }) },
      ]);
    } else if (w.k === 'fly') {
      startPick('fly', w);
      signSpace(s.pos[p], s, w.raid ? '点亮着的格子直飞过去，或者不飞，叫拆迁队拆对手一座城市。' : '点棋盘上亮着的格子，选一站直飞过去。');
      pickButtons();
    } else if (w.k === 'raid') {
      startPick('raid', w);
      signRaid(-1, s);
      pickButtons();
    } else if (w.k === 'react') {
      signReact(w, s);
      if (hotseat()) fx('toast', { title: `交给${SEATS[p].name}：要加价吗？`, items: [], tone: p ? 'blue' : 'red', who: { name: SEATS[p].name, color: `var(--p${p})` } });
      const cost = (ZB.DUEL && ZB.DUEL.reactCost) || 2, k = (ZB.DUEL && ZB.DUEL.reactFactor) || 1.5;
      buttons([
        { t: `加价 ×${k}（${SVG.bolt}${cost}）`, main: true, tint: p, go: () => dispatch({ type: 'react', yes: true }) },
        { t: '不加价', go: () => dispatch({ type: 'react', yes: false }) },
      ]);
    } else if (w.k === 'buyout') {
      signBuyout(w, s);
      buttons([
        { t: `收购 <b>${money(w.cost)}</b>`, main: true, go: () => dispatch({ type: 'buyout', yes: true }) },
        { t: '不收购', go: () => dispatch({ type: 'buyout', yes: false }) },
      ]);
    } else if (w.k === 'pick') {
      const c = showChoice(w);
      buttons(c.o.map((o, k) => ({ t: duelWords(o.b), main: k === 0, go: () => dispatch({ type: 'pick', o: k }) })));
    } else if (w.k === 'fun') {
      signSpace(s.pos[p], s, '挑一个小游戏：转盘碰运气，问答考知识，猜大小看胆量。');
      buttons(['wheel', 'quiz', 'hilo'].map((g, k) => ({ t: GAMES[g], main: k === 0, go: () => dispatch({ type: 'fun', g }) })));
    } else if (w.k === 'bet') {
      signSpace(ZB.VEGAS, s, `下注 ${money(HILO.stake)} 玩猜大小：猜下一张牌比这张大还是小，猜对奖金翻倍，最多猜 ${HILO.steps} 次。`);
      buttons([
        { t: `下注 <b>${money(HILO.stake)}</b>`, main: true, go: () => dispatch({ type: 'bet', yes: true }) },
        { t: '不玩', go: () => dispatch({ type: 'bet', yes: false }) },
      ]);
    } else if (w.k === 'wheel' || w.k === 'quiz' || w.k === 'hilo') gameView(w, true);
    else if (w.k === 'raise') openRaise(w);
    // in a duel nobody can stall: when the clock runs out the computer makes this call
    if (isDuel()) {
      const id = run, at = w;
      startClock(() => { if (id === run && !busy && st && st.wait === at) { if (w.k !== 'react') say(`${who(p)} 超时，电脑代为决定。`); dispatch(timeoutAct(st), true, true); } }, w.k === 'react' ? reactMs() : DECIDE_MS, undefined, clockKey(w));
      // tell the host this prompt is on screen now, so its backstop clock counts from here
      if (net.on && !amHost()) send({ t: 'act', a: { type: 'seen' }, seq: net.seq });
    }
  }

  // ---- the launch pad (duel): a big round GO with the multiplier pill beside it
  function setPad(pill, m, w) {
    const en = (st.players[w.p].energy) || 0;
    pill.dataset.m = m;
    pill.querySelector('.mp-x').textContent = 'x' + m;
    pill.querySelector('.mp-c').innerHTML = m > 1 ? `${SVG.bolt}${MULT_COST[m]}` : '免费';
    pill.querySelectorAll('.mp-o i').forEach((i) => i.classList.toggle('on', +i.dataset.m === m));
    const pe = btns.querySelector('.pad-en b');
    if (pe) pe.textContent = m > 1 ? `${en}→${en - MULT_COST[m]}` : en;
    const go = btns.querySelector('.go');
    if (go) go.dataset.m = m;
    if (!reduced && pill.animate) pill.animate([{ transform: 'scale(1.18) rotate(-4deg)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'cubic-bezier(.2,1.6,.4,1)' });
  }
  function launchPad(w, ghost) {
    const p = w.p, en = (st.players[p].energy) || 0, opts = (w.mults || [1, 2, 3]).filter((m) => MULT_COST[m] !== undefined);
    const ok = (m) => en >= MULT_COST[m];
    if (ghost) {
      // someone else's pad: the same controls, not ours to press
      btns.innerHTML = `<div class="launch ghost" style="--pc:var(--p${p})"><span class="pad-en">${SVG.bolt}<b>${en}</b><small>${SEATS[p].name}</small></span>`
        + `<span class="go" data-m="1"><span class="go-in"><b>GO</b><small>${SEATS[p].name}</small></span></span>`
        + `<span class="mpill" data-m="1"><span class="mp-x">x1</span><span class="mp-c">免费</span><span class="mp-o">${opts.map((m) => `<i data-m="${m}" class="${ok(m) ? '' : 'no'}${m === 1 ? ' on' : ''}">x${m}</i>`).join('')}</span></span></div>`;
      btns.classList.add('pad');
      return;
    }
    rollM = 1; // every roll prompt starts at x1
    const last = lastRollOf(p), left = view && view.final ? Math.max(1, st.rounds - st.round + 1) : 0;
    const goSub = last ? '最后一掷' : left ? `最后 ${left} 掷` : w.again ? '再掷一次' : '掷骰子';
    const full = en + ((ZB.DUEL && ZB.DUEL.energyTurn) || 2) > ((ZB.DUEL && ZB.DUEL.energyMax) || 12);
    btns.innerHTML = `<div class="launch${last ? ' last' : ''}" style="--pc:var(--p${p})">`
      + `<span class="pad-en" title="能量">${SVG.bolt}<b>${en}</b><small>能量</small></span>`
      + `<button type="button" class="go" aria-label="${goSub}"><span class="go-in"><b>GO</b><small>${goSub}</small></span></button>`
      + `<button type="button" class="mpill" aria-label="倍率"><span class="mp-x"></span><span class="mp-c"></span><span class="mp-o">${opts.map((m) => `<i data-m="${m}" class="${ok(m) ? '' : 'no'}">x${m}</i>`).join('')}</span></button>`
      + '</div>';
    btns.classList.add('pad');
    const pill = btns.querySelector('.mpill'), go = btns.querySelector('.go');
    const f = forecastFor(p);
    // energy about to overflow: the pill asks to be used
    pill.classList.toggle('nudge', full);
    if (full) pill.insertAdjacentHTML('beforeend', `<span class="mp-tip">能量快满了：x2 只要 ${MULT_COST[2]}⚡</span>`);
    const draw = () => {
      pill.dataset.m = rollM;
      pill.querySelector('.mp-x').textContent = 'x' + rollM;
      pill.querySelector('.mp-c').innerHTML = rollM > 1 ? `${SVG.bolt}${MULT_COST[rollM]}` : '<span class="zh">免费</span>';
      pill.querySelectorAll('.mp-o i').forEach((i) => i.classList.toggle('on', +i.dataset.m === rollM));
      pill.setAttribute('aria-label', `倍率 x${rollM}，${rollM > 1 ? `花 ${MULT_COST[rollM]} 点能量` : '免费'}，点一下换`);
      btns.querySelector('.pad-en b').textContent = rollM > 1 ? `${en}→${en - MULT_COST[rollM]}` : en;
      go.dataset.m = rollM;
      if (f) { drawForecast(f, rollM); signForecast(p, rollM, f, !!w.again); pill.setAttribute('aria-label', pill.getAttribute('aria-label') + '。' + plain(forecastLine(f, rollM))); }
    };
    pill.addEventListener('click', () => {
      coachDone();
      pill.classList.remove('nudge');
      const tip = pill.querySelector('.mp-tip');
      if (tip) tip.remove();
      const can = opts.filter(ok);
      rollM = can[(can.indexOf(rollM) + 1) % can.length] || 1;
      draw();
      fx('sfx', rollM > 1 ? 'bonus' : 'tick');
      if (!reduced && pill.animate) pill.animate([{ transform: 'scale(1.18) rotate(-4deg)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'cubic-bezier(.2,1.6,.4,1)' });
    });
    pill.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown' && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      const can = opts.filter(ok), d = e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 1 : -1;
      rollM = can[(can.indexOf(rollM) + d + can.length) % can.length] || 1;
      draw();
    });
    go.addEventListener('click', () => { const m = rollM; rollM = 1; coachDone(); clearForecast(); fx('sfx', 'dice'); dispatch({ type: 'roll', m }); });
    draw();
    coachPill(pill);
    clockAttach();
  }

  // ---- the forecast (R44): the 11 stops this roll can reach, and what each multiplier risks
  const lastRollOf = (p) => { try { return !!(isDuel() && ZB.lastRoll && ZB.lastRoll(st, p)); } catch (err) { return false; } };
  function forecastFor(p) {
    if (!isDuel() || !ZB.forecast) return null;
    try { return ZB.forecast(st, p); } catch (err) { return null; }
  }
  function clearForecast() {
    board.classList.remove('forecast');
    cells.forEach((c) => { c.classList.remove('fc', 'fc-bad', 'fc-good'); const t = c.querySelector('.fct'); if (t) t.remove(); });
  }
  function drawForecast(f, m) {
    clearForecast();
    board.classList.add('forecast');
    f.stops.forEach((x) => {
      const c = cells[x.i];
      if (!c) return;
      const bad = x.kind === 'toll' || x.amt < 0, good = !bad && (x.kind === 'lap' || x.kind === 'pot' || x.kind === 'bounty' || x.amt > 0);
      c.classList.add('fc');
      c.classList.toggle('fc-bad', bad);
      c.classList.toggle('fc-good', good);
      c.style.setProperty('--fp', Math.min(1, 0.35 + x.p * 5).toFixed(2));
      if (bad || good) {
        // the same formula as the engine's byMult: the multiplied part times m plus the fixed part
        const v = stopAmt(x, m);
        if (v == null) return;
        const t = document.createElement('span');
        t.className = 'fct';
        t.textContent = (v < 0 ? '−' : '+') + money(Math.abs(v)) + (x.react ? ' ⚡' : '');
        if (x.react) t.title = x.reactByMult && x.reactByMult[m] != null ? `对手加价时 ${money(x.reactByMult[m])}` : '对手可能加价 ×1.5';
        c.appendChild(t);
      }
    });
  }
  // a stop's cash at multiplier m: from the engine's split when it has one; otherwise only what is safe to say
  function stopAmt(x, m) {
    if (x.mp != null) return Math.round(m * x.mp + (x.fp || 0));
    if (m === 1) return Math.round(x.amt);
    return x.kind === 'toll' ? Math.round(x.amt * m) : null;
  }
  const kindName = (i) => (i === 0 ? '经过起点' : SPACES[i].t === 'pot' ? '旅行基金' : label(i));
  function forecastLine(f, m) {
    const b = f.byMult && f.byMult[m];
    if (!b) return '';
    const best = b.best > 0 ? `最好 <b>+${money(b.best)}</b>（${kindName(b.bestI)}）` : '最好 不赚不赔';
    const ws = f.stops.find((x) => x.i === b.worstI);
    const k = (ZB.DUEL && ZB.DUEL.reactFactor) || 1.5;
    const rw = b.worstReact != null ? b.worstReact : ws && ws.react ? Math.round(b.worst * k / 5) * 5 : null;
    const rwI = b.worstReactI != null ? b.worstReactI : b.worstI;
    const lm = view && view.level[b.worstI] >= 3 ? '地标' : '';
    const reactNote = rw != null && rw < b.worst ? (rwI === b.worstI ? `，被加价 −${money(-rw)}` : '') : '';
    const reactElse = rw != null && rw < b.worst && rwI !== b.worstI ? ` · 被加价最坏 <b>−${money(-rw)}</b>（${kindName(rwI)}）` : '';
    const worst = b.worst < 0 ? `最坏 <b>−${money(-b.worst)}</b>（${kindName(b.worstI)}${lm}${reactNote}）${reactElse}` : '最坏 不亏';
    return `x${m}：${best} · ${worst} · 安全 <b>${Math.round(b.safe * 100)}%</b>`;
  }
  function signForecast(p, m, f, again, aiNote) {
    const s = view, d = decider(p);
    const gap = trailBy(s, p);
    setSign({
      kind: 'turn', g: 'var(--card)', b: `var(--p${p})`, title: `${SEATS[p].name}的回合`, pic: s.pos[p], badge: badge(p),
      text: aiNote || (`${again ? '掷出了对子，再掷一次。' : ''}${d === 'me' && st.round <= 3 ? '前路亮起来的格子都可能停：红的要付钱，金的有钱拿。' : ''}`),
      facts: `<span class="fcl">${forecastLine(f, m)}</span>${gap > 0 && s.final ? `<span class="behind">还差 <b>${money(gap)}</b> 反超</span>` : ''}`,
    });
  }
  // how far p's worth is behind the opponent's (0 when ahead)
  const trailBy = (s, p) => (s && s.cash.length === 2 ? Math.max(0, worthOf(s, 1 - p) - worthOf(s, p)) : 0);

  // ---- a one-time coach mark on the multiplier pill (R50)
  function coachPill(pill) {
    let seen = false;
    try { seen = localStorage.getItem('zbmg.coach.pill') === '1'; } catch (err) { seen = true; }
    if (seen || !pill) return;
    pill.classList.add('coached');
    const say0 = post.querySelector('.say p');
    if (say0) say0.innerHTML = '<b class="coach-t">新手提示：点 GO 右边的倍率，这一步收到和付出的钱都 ×2 / ×3。</b>';
  }
  function coachDone() {
    const c = btns.querySelector('.mpill.coached');
    if (c) c.classList.remove('coached');
    try { localStorage.setItem('zbmg.coach.pill', '1'); } catch (err) { /* fine */ }
  }

  // ---- the other person's decision online (R18): the same view of it as of the computer's, without knowing the answer
  function awayPreview(w) {
    const nm = SEATS[w.p].name;
    if (w.k === 'roll') { launchPad(w, true); const f = forecastFor(w.p); if (f) signForecast(w.p, 1, f, !!w.again, `${nm}在选倍率…`); }
    else if (w.k === 'raid' || (w.k === 'fly' && w.raid)) {
      startPick(w.k === 'raid' ? 'raid' : 'fly', w);
      pick.preview = true;
      if (w.k === 'raid') { board.classList.add('raiding'); setSign({ kind: 'event', g: 'var(--fate)', tab: '拆迁队', title: `${nm} 正在挑你的城市拆迁`, text: '亮红的是可能被拆的城市。防护罩会挡下这一次。', pic: view.pos[w.p] }); }
      else setSign({ kind: 'plain', g: 'var(--paint)', tab: '航天中心', title: `${nm}在航天中心`, text: '可能飞往亮着的格子，也可能叫拆迁队拆你的一座城市。', pic: view.pos[w.p] });
    } else if (w.k === 'buyout') {
      const o = view.owner[w.i];
      const you = decider(o) === 'me' && !hotseat() ? '你' : SEATS[o].name;
      setSign({ kind: 'place', g: `var(--${SPACES[w.i].g})`, tab: '强行收购', title: `${nm} 想收购${you}的${SPACES[w.i].n}`, en: english(w.i), pic: w.i,
        text: `${winsWith(view, w.p, w.i) ? '<b class="win">收购了就垄断获胜!</b> ' : ''}钱给${you}，建筑保留。`,
        facts: `<span>收购价 <b>${money(w.cost)}</b></span><span>${nm}的现金 <b>${money(view.cash[w.p])}</b></span>` });
      here(w.i);
    } else if (w.k === 'react') {
      here(w.i);
      const k = (ZB.DUEL && ZB.DUEL.reactFactor) || 1.5, cost = (ZB.DUEL && ZB.DUEL.reactCost) || 2;
      setSign({ kind: 'place', g: `var(--${SPACES[w.i].g || 'park'})`, tab: '加价', title: `${nm} 在考虑加价…`, en: english(w.i), pic: w.i,
        text: `花 ${cost} 点能量，过路费 ×${k}：${money(w.amt)} 可能涨到 ${money(Math.round(w.amt * k / 5) * 5)}。` });
    }
  }

  // ---- the computer's turn, shown: returns how long to show it (0: nothing special to show)
  function aiPreview(w, a) {
    if (!a || reduced) return 0;
    if (w.k === 'roll') {
      launchPad(w, true);
      const pill = btns.querySelector('.mpill'), m = a.m || 1;
      const f = forecastFor(w.p);
      if (f && f.byMult[m]) {
        const b = f.byMult[m], nm = SEATS[w.p].name;
        const why = m > 1 ? (b.safe >= 0.8 ? `${nm} 看准前路风险不大，开 x${m}` : b.ev > 0 ? `${nm} 赌一把，开 x${m}` : `${nm} 硬着头皮开 x${m}`) : `${nm} 不开倍率`;
        drawForecast(f, m);
        signForecast(w.p, m, f, !!w.again, why + '。');
      }
      if (m > 1 && pill) {
        // the pill ticks up to its choice, the way a person would tap it
        const steps = (w.mults || [1, 2, 3]).filter((x) => x > 1 && x <= m);
        steps.forEach((x, k) => setTimeout(() => { if (pill.isConnected) { setPad(pill, x, w); fx('sfx', 'tick'); } }, 300 + k * 260));
        return 700 + steps.length * 260;
      }
      return 650;
    }
    if (w.k === 'raid' || (w.k === 'fly' && (a.type === 'fly' || a.type === 'raid-call'))) {
      startPick(w.k === 'raid' ? 'raid' : 'fly', w);
      pick.preview = true;
      const to = a.type === 'raid' ? a.i : a.type === 'fly' ? a.to : null;
      if (w.k === 'raid') signRaid(-1, view);
      setTimeout(() => {
        if (!pick) return;
        if (to != null && cells[to]) { pick.sel = to; cells.forEach((x, k) => x.classList.toggle('sel', k === to)); if (w.k === 'raid') signRaid(to, view); else signSpace(to, view); fx('sfx', 'tick'); }
        else if (a.type === 'raid-call') { board.classList.add('raiding'); setSign({ kind: 'event', g: 'var(--fate)', tab: '拆迁队', title: `${SEATS[w.p].name}不飞了`, text: '叫来拆迁队，要拆你的城市！', pic: view.pos[w.p] }); }
      }, 700);
      return 1700;
    }
    if (w.k === 'buyout') { awayPreview(w); return 1500; }
    if (w.k === 'react') { awayPreview(w); return 700; }
    if (w.k === 'buy' || w.k === 'up') return 800;
    return 0;
  }

  // ---- picking a stop on the board: where to fly, or which city to raid
  function startPick(kind, w) {
    pick = { kind, opts: w.opts || [], sel: -1, raid: !!w.raid };
    board.classList.add('picking');
    board.classList.toggle('raiding', kind === 'raid');
    pick.opts.forEach((i) => cells[i].classList.add('can'));
  }
  function signRaid(i, s) {
    if (i < 0) {
      setSign({ kind: 'event', g: 'var(--fate)', tab: '拆迁队', title: '选一座城市拆掉', pic: s.pos[st.wait ? st.wait.p : st.cur],
        text: '对手亮红的城市都能拆：有建筑就拆掉一层，空地直接收回银行。对手有防护罩会挡掉这一次。',
        facts: `<span>可选 <b>${pick ? pick.opts.length : 0}</b> 座</span>` });
      return;
    }
    const o = s.owner[i], lv = s.level[i], sh = (s.shield && s.shield[o]) || 0, sp = SPACES[i];
    const b = { owner: s.owner, level: s.level, mode: s.mode };
    const after = lv > 0 ? ZB.cityToll(sp.p, lv - 1, ZB.countRegion(b, o, sp.g), s) : 0;
    // the short line says what happens; the numbers sit in the facts row, which is never cut off
    const text = sh ? `${who(o)} 有防护罩，这次会被挡下（用掉一个）。` : lv > 0 ? `拆掉一层：${LEVELS[lv]}变成${LEVELS[lv - 1]}。` : `只是地皮：拆了地契回到银行。`;
    const facts = sh ? `<span>防护罩 <b>${sh}</b> → <b>${sh - 1}</b></span>`
      : lv > 0 ? `<span>过路费 <b>${money(ZB.toll(s, i))}</b> → <b>${money(after)}</b></span>` : `<span>${who(o)} 少一处产业</span>`;
    setSign({ kind: 'place', g: `var(--${sp.g})`, tab: '拆迁队', title: sp.n, en: english(i), text, facts, pic: i });
  }
  // 加价 (R49): the owner may raise the toll the mover is about to pay
  function signReact(w, s) {
    const i = w.i, o = s.cur, k = (ZB.DUEL && ZB.DUEL.reactFactor) || 1.5, cost = (ZB.DUEL && ZB.DUEL.reactCost) || 2;
    const hs = hotseat(), nm = SEATS[w.p].name;
    here(i);
    setSign({ kind: 'turn', g: 'var(--card)', b: `var(--p${w.p})`, badge: badge(w.p), tab: '加价', title: hs ? `${nm}：要加价吗？` : `${SEATS[o].name}停在你的${SPACES[i].n}`, en: hs ? `${SEATS[o].name}停在${SPACES[i].n}` : english(i), pic: i,
      text: `花 ${cost} 点能量，这次过路费 ×${k}：从 ${money(w.amt)} 涨到 ${money(Math.round(w.amt * k / 5) * 5)}。${Math.round(reactMs() / 1000)} 秒内决定。`,
      facts: `<span>你的能量 <b>${(s.energy && s.energy[w.p]) || 0}</b></span>` });
  }
  // match point (R45): cities that would win a player the duel by monopoly
  const matchOf = (s, p) => { try { return isDuel() && ZB.matchPoint ? ZB.matchPoint(s, p) : []; } catch (err) { return []; } };
  const winsWith = (s, p, i) => matchOf(s, p).indexOf(i) >= 0;
  function signBuyout(w, s) {
    const i = w.i, sp = SPACES[i], o = s.owner[i], lv = s.level[i], p = w.p;
    const after = s.owner.slice(); after[i] = p;
    const mine = ZB.countRegion({ owner: after }, p, sp.g), size = ZB.regionSize(sp.g);
    const full = Object.keys(REGIONS).filter((g) => ZB.countRegion({ owner: after }, p, g) === ZB.regionSize(g)).length;
    const b2 = { owner: after, level: s.level, mode: s.mode };
    const text = (winsWith(s, p, i) ? '<b class="win">收购这里就垄断获胜!</b> ' : '') + `买下${who(o)}的${LEVELS[lv]}，建筑保留，钱给${who(o)}。`;
    const facts = `<span>收购价 <b>${money(w.cost)}</b></span><span>${REGIONS[sp.g].n} <b>${mine}/${size}</b>${mine === size ? ' 凑齐!' : ''}</span>`
      + `<span>过路费 → <b>${money(ZB.toll(Object.assign({}, s, b2), i))}</b></span>${full >= 2 ? `<span>垄断 <b>${full}/3</b></span>` : ''}<span>现金 <b>${money(s.cash[p])}</b></span>`;
    setSign({ kind: 'place', g: `var(--${sp.g})`, tab: '强行收购', title: sp.n, en: english(i), text, pic: i, facts });
    here(i);
  }

  // a choice card stays on the sign while it is decided, with both options spelled out
  function showChoice(w) {
    const d = DECK[w.deck], c = d.cards[w.c];
    setSign({ kind: d.kind, g: d.g, tab: d.tab, title: duelWords(c.n), text: duelWords(c.x), facts: c.o.map((o) => `<span><b>${duelWords(o.b)}</b>：${duelWords(plain(o.x))}</span>`).join(''), pic: view.pos[w.p] });
    return c;
  }

  // ------------------------------------------------------------------ the three small games, played in a sheet
  const SUITS = ['♠', '♥', '♦', '♣'];
  const face = (v) => ({ 1: 'A', 11: 'J', 12: 'Q', 13: 'K' }[v] || String(v));
  const playing = (v, k, cls) => `<span class="pc${cls ? ' ' + cls : ''}${k % 4 === 1 || k % 4 === 2 ? ' red' : ''}"><b>${face(v)}</b><i>${SUITS[k % 4]}</i></span>`;
  const WCOL = ['#ffc928', '#d1493f', '#3a9a5b', '#2f6fb0', '#ff8f6b', '#8c69b8', '#22a6b8', '#6b7078'];
  const wheelList = () => (st && ZB.wheelOf ? ZB.wheelOf(st) : WHEEL);
  function wheelSVG() {
    const WHEEL = wheelList();
    const n = WHEEL.length, r = 100, seg = (k) => {
      const a0 = ((k * 360) / n - 90) * Math.PI / 180, a1 = (((k + 1) * 360) / n - 90) * Math.PI / 180;
      return `M0 0L${(r * Math.cos(a0)).toFixed(1)} ${(r * Math.sin(a0)).toFixed(1)}A${r} ${r} 0 0 1 ${(r * Math.cos(a1)).toFixed(1)} ${(r * Math.sin(a1)).toFixed(1)}Z`;
    };
    const labels = WHEEL.map((w, k) => {
      const mid = ((k + 0.5) * 360) / n - 90, rad = mid * Math.PI / 180, flip = Math.cos(rad) < -0.01;
      return `<text x="${(60 * Math.cos(rad)).toFixed(1)}" y="${(60 * Math.sin(rad)).toFixed(1)}" transform="rotate(${flip ? mid + 180 : mid} ${(60 * Math.cos(rad)).toFixed(1)} ${(60 * Math.sin(rad)).toFixed(1)})" fill="${k === 0 || k === 4 ? '#14161a' : '#fff'}">${duelWords(w.b)}</text>`;
    }).join('');
    return `<svg class="wheel" viewBox="-112 -122 224 234" aria-hidden="true"><circle r="110" fill="#14161a"/><g class="spin">${WHEEL.map((w, k) => `<path d="${seg(k)}" fill="${WCOL[k]}" stroke="#14161a" stroke-width="2"/>`).join('')}${labels}</g><circle r="15" fill="#fdf6e3" stroke="#14161a" stroke-width="3"/><path d="M-11 -121h22l-11 24z" fill="#fdf6e3" stroke="#14161a" stroke-width="3" stroke-linejoin="round"/></svg>`;
  }

  function gameView(w, human) {
    const p = w.p, head = `<h3 class="plain">${badge(p)}${SEATS[p].name}玩${GAMES[w.k]}</h3>`;
    const thinking = human ? '' : `<p class="gres">${SEATS[p].name}在想<span class="dots"><i></i><i></i><i></i></span></p>`;
    let html = '';
    if (w.k === 'wheel') {
      html = `${head}<div class="game g-wheel"><div class="wheelbox">${wheelSVG()}</div>${human ? '<p class="gres">转盘停在哪一格，就得到什么。</p><div class="stack"><button type="button" class="btn main" data-g="spin">转动转盘</button></div>' : thinking}</div>`;
    } else if (w.k === 'quiz') {
      const q = QUIZ[w.q];
      html = `${head}<div class="game g-quiz"><div class="pv qpic">${art(q.i)}</div><p class="qq">${q.q}</p><div class="opts">${w.opts.map((o, k) => `<button type="button" class="btn opt-a" data-ans="${k}"${human ? '' : ' disabled'}>${q.a[o]}</button>`).join('')}</div>${human ? `<p class="gres">答对得 ${money(QUIZ_PRIZE)}。</p>` : thinking}</div>`;
    } else if (w.k === 'hilo') {
      const rule = w.stake ? `押金 ${money(w.stake)}。猜对一次奖金翻倍，猜错押金归旅行基金。` : `免费玩。第一次猜对得 ${money(HILO.first)}，之后每猜对一次翻倍，猜错就什么也没有。`;
      const can = human ? `<div class="row3"><button type="button" class="btn main" data-g="hi">比它大</button><button type="button" class="btn main" data-g="lo">比它小</button>${w.step > 0 ? `<button type="button" class="btn" data-g="stop">收手 <b>${money(w.pay != null ? w.pay : w.win)}</b></button>` : ''}</div>` : '';
      html = `${head}<div class="game g-hilo"><p class="fine">下一张牌比这张大，还是比这张小？最多猜 ${HILO.steps} 次，A 最小，K 最大，点数相同的重发。${rule}</p>`
        + `<div class="table">${playing(w.card, w.step, 'cur')}${playing(1, 0, 'back')}</div><p class="gres">${w.step ? `已经猜对 ${w.step} 次，现在的奖金 ${money(w.win)}。` : w.stake ? `现在的奖金 ${money(w.win)}。` : '还没开始。'}</p>${can || thinking}</div>`;
    }
    openSheet(html, true);
  }
  const gameOpen = () => !sheet.hidden && !!sheetBody.querySelector('.game');
  function setGameResult(text, good) {
    const r = sheetBody.querySelector('.game .gres');
    if (!r) return;
    r.textContent = text;
    r.className = 'gres ' + (good ? 'good' : 'bad');
  }
  function closeGame() { if (gameOpen()) closeSheet(); }

  async function showWheel(e) {
    const WHEEL = wheelList();
    const w = WHEEL[e.seg];
    say(`${who(e.p)} 转动幸运转盘，停在“${duelWords(w.b)}”。`);
    if (!gameOpen() && !fast) gameView({ k: 'wheel', p: e.p }, false);
    if (gameOpen()) {
      sheetBody.querySelectorAll('[data-g]').forEach((b) => { b.disabled = true; });
      const g = sheetBody.querySelector('.wheel .spin'), deg = 360 / WHEEL.length;
      // whole turns, then stop with the chosen slice under the pointer, not quite in its middle
      const turn = 360 * (fast ? 3 : 5) + 360 - (e.seg + 0.5) * deg + (Math.random() - 0.5) * deg * 0.6; // each game draws a fresh wheel at 0
      const dur = reduced || !g ? 0 : fast ? 1200 : 2800;
      if (g) g.style.transition = `transform ${dur}ms cubic-bezier(.15,.7,.2,1)`;
      if (g) g.style.transform = `rotate(${turn}deg)`;
      await raw(dur + 150);
      setGameResult(`停在“${duelWords(w.b)}”。`, w.k !== 'pay' && w.k !== 'none');
      await pause(1000);
      closeGame();
    }
  }

  async function showQuiz(e) {
    const q = QUIZ[e.q];
    if (!gameOpen() && !fast) gameView({ k: 'quiz', p: e.p, q: e.q, opts: e.opts }, false);
    if (gameOpen()) {
      sheetBody.querySelectorAll('.opt-a').forEach((b, k) => {
        b.disabled = true;
        if (e.opts[k] === 0) b.classList.add('right');
        else if (k === e.a) b.classList.add('wrong');
      });
      setGameResult(e.ok ? `答对了，得 ${money(QUIZ_PRIZE)}。` : `答错了，正确答案是${q.a[0]}。`, e.ok);
      await pause(1700);
      closeGame();
    }
    say(`${who(e.p)} 答${q.q.replace(/？$/, '')}：${e.ok ? '答对了' : `答错了，正确答案是${q.a[0]}`}。`);
  }

  async function showHilo(e) {
    say(`${who(e.p)} 猜${e.g === 'hi' ? '大' : '小'}，翻出 ${face(e.to)}，${e.ok ? '猜对了' : '猜错了'}。`);
    if (!gameOpen() && !fast) gameView({ k: 'hilo', p: e.p, card: e.from, win: 0, step: e.step - 1, stake: e.stake }, false);
    if (gameOpen()) {
      sheetBody.querySelectorAll('[data-g]').forEach((b) => { b.disabled = true; });
      const back = sheetBody.querySelector('.pc.back') || sheetBody.querySelector('.table .pc:last-child');
      if (back) back.outerHTML = playing(e.to, e.step, 'flip ' + (e.ok ? 'ok' : 'no'));
      setGameResult(e.ok ? (e.done ? `猜对了！${e.step} 次全中，奖金 ${money(e.win)}。` : `猜对了，奖金涨到 ${money(e.pay != null ? e.pay : e.win)}。`) : `翻出 ${face(e.to)}，猜错了${e.stake ? `，押金 ${money(e.stake)} 进了旅行基金` : ''}。`, e.ok);
      await pause(e.done ? 900 : 1100);
      if (e.done && !e.ok) { await pause(500); closeGame(); }
    }
  }

  function pickButtons() {
    const sel = pick.sel;
    if (pick.kind === 'raid') {
      buttons([{ t: sel < 0 ? '先选一座城市' : `拆掉${SPACES[sel].n}`, main: true, off: sel < 0, go: () => dispatch({ type: 'raid', i: sel }) }]);
      return;
    }
    buttons([
      { t: sel < 0 ? '先选一站' : '飞过去', main: true, off: sel < 0, go: () => dispatch({ type: 'fly', to: sel }) },
      pick.raid ? { t: `${SVG.raid}叫拆迁队`, go: () => dispatch({ type: 'raid-call' }) } : null,
      { t: '不飞了', go: () => dispatch({ type: 'fly', to: null }) },
    ].filter(Boolean));
  }
  function endPick() {
    if (!pick) return;
    pick = null;
    board.classList.remove('picking', 'raiding');
    cells.forEach((c) => c.classList.remove('can', 'sel'));
  }

  // ------------------------------------------------------------------ sheets
  function openSheet(html, modal) {
    if (sheet.hidden) lastFocus = document.activeElement;
    // the countdown ring is drawn above everything: it goes while a menu or the rules are open
    if (!modal && clock.ring) { try { clock.ring.stop(); } catch (err) { /* gone */ } clock.ring = null; if (clock.el) clock.el.classList.remove('clocked'); clock.el = null; }
    sheetBody.innerHTML = html;
    sheet.dataset.modal = modal ? '1' : '';
    sheetX.hidden = !!modal;
    sheet.hidden = false;
    sheetCard.scrollTop = 0;
    sheetCard.focus({ preventScroll: true });
  }
  function closeSheet() {
    if (sheet.hidden) return;
    sheet.hidden = true;
    if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
    clockAttach();
  }
  const softClose = () => { if (!sheet.dataset.modal) closeSheet(); };

  const pips = (n) => `<span class="pips">${[1, 2, 3].map((k) => `<i${k <= n ? ' class="on"' : ''}></i>`).join('')}</span>`;
  // one line of a property list: its picture, its name, and whatever goes on the right
  const row = (i, sub, right) => `<li class="${tint(i)}"><span class="pv">${art(i)}</span><span class="nm">${SPACES[i].n}<small>${sub}</small></span>${right}</li>`;

  // how many cards a deck deals in this game's mode (duel adds its own cards)
  const deckSize = (d) => {
    const mode = isDuel() || (!st && cfg.mode === 'duel') ? 'duel' : 'classic';
    if (ZB.deckSize) { try { return ZB.deckSize(mode, d); } catch (err) { /* fall back */ } }
    return (d === 'chance' ? CHANCE : FATE).filter((c) => mode === 'duel' || !c.duel).length;
  };
  function openSpace(i) {
    const sp = SPACES[i], s = view, b = { owner: s.owner, level: s.level, mode: s.mode };
    let kind = 'plain', g = 'var(--paint)', pills = `<span class="pill soft">${sp.st}</span>`, body = '';
    if (sp.t === 'city') {
      const o = s.owner[i], k = o < 0 ? 1 : ZB.countRegion(b, o, sp.g);
      kind = 'place'; g = `var(--${sp.g})`;
      pills = `<span class="pill" style="--g:${g}">${REGIONS[sp.g].n}</span>` + pills;
      body = `<p>${o < 0 ? `还没有主人，售价 <b class="n">${money(price(i, s))}</b>。` : `${who(o)} 的产业。${SEATS[o].name}在${REGIONS[sp.g].n}有 ${k} 座城市。`}</p>`
        + `<table class="tolls"><caption>别人停在这里要付的过路费</caption>${LEVELS.map((nm, l) => `<tr class="${o >= 0 && l === s.level[i] ? 'now' : ''}"><th>${pips(l)}${nm}</th><td>${money(ZB.cityToll(sp.p, l, k, s))}</td></tr>`).join('')}</table>`
        + (i === ZB.VEGAS ? `<p>不管这里是谁的，停下时都可以下注 ${money(HILO.stake)} 玩猜大小。</p>` : '')
        + `<p class="fine">每升一级花 ${money(upPrice(i, s))}。${REGIONS[sp.g].n}一共 ${ZB.regionSize(sp.g)} 座城市，每多拥有一座，过路费加 ${RULES.regionStep * 100}%。</p>`;
    } else if (sp.t === 'park') {
      const o = s.owner[i], k = o < 0 ? 0 : ZB.countParks(b, o);
      kind = 'place'; g = 'var(--park)';
      pills = `<span class="pill" style="--g:${g}">国家公园</span>` + pills;
      body = `<p>${o < 0 ? `还没有主人，售价 <b class="n">${money(price(i, s))}</b>。` : `${who(o)} 的公园。${SEATS[o].name}一共有 ${k} 座公园。`}</p>`
        + `<table class="tolls"><caption>门票按主人拥有的公园数量算</caption>${RULES.park.map((v, n) => `<tr class="${n + 1 === k ? 'now' : ''}"><th>${n + 1} 座公园</th><td>${money(ZB.parkFee ? ZB.parkFee(n + 1, s) : v)}</td></tr>`).join('')}</table>`
        + '<p class="fine">公园不能升级。</p>';
    } else if (DECK[sp.t]) {
      const d = DECK[sp.t];
      kind = d.kind; g = d.g;
      pills = `<span class="pill" style="--g:${g}${sp.t === 'chance' ? ';color:var(--ink)' : ''}">${d.tab}</span>` + pills;
      body = sp.t === 'chance'
        ? `<p>停在这里抽一张机会卡，一共 ${deckSize('chance')} 张。多半是好事：奖金、免费升级、${isDuel() ? '防护罩、拆迁队、能量饮料' : '会员卡'}、嘉年华门票，有的要你二选一。</p>`
        : `<p>停在这里抽一张命运卡，一共 ${deckSize('fate')} 张。可能交税、被龙卷风刮掉一层楼、和旅伴换位置，也可能得到一笔遗产。</p>`;
    } else if (sp.t === 'fun') {
      kind = 'fun'; g = 'var(--fun)';
      pills = '<span class="pill" style="--g:var(--fun)">小游戏</span>' + pills;
      body = `<p>停在这里免费玩一个小游戏：</p><ul class="list"><li><b>幸运转盘</b>：奖金、${isDuel() ? '防护罩、拆迁队' : '会员卡'}、前进三站，也可能倒扣 $80。</li><li><b>知识问答</b>：一道关于美国的选择题，答对得 ${money(QUIZ_PRIZE)}。</li><li><b>猜大小</b>：猜下一张牌比这张大还是小，最多 ${HILO.steps} 次，奖金越翻越多。</li></ul>`;
    } else if (sp.t === 'gas') {
      body = `<p>停在这里付 ${money(RULES.gas)} 油钱。</p>`;
    } else if (sp.t === 'pot') {
      body = `<p>旅行基金现在有 <b class="n">${money(s.pot)}</b>。油钱和见闻卡上的罚款都存在这里。</p>`;
    } else if (sp.t === 'fly') {
      body = '<p>可以飞到任何一处没被别人占的城市或公园，落地后照常买地或升级。也可以选择不飞。</p>' + (isDuel() ? '<p>双人对决里，对手有城市时也可以不飞，改叫拆迁队拆对手一座城市。</p>' : '');
    } else if (sp.t === 'snow') {
      body = '<p>停在这里的人，下一回合不能掷骰子。</p>';
    }
    openSheet(`<div class="pills">${pills}</div><div class="card k-${kind}" style="--g:${g}"><div class="pv">${art(i)}<h3>${label(i)}<span>${english(i)}</span></h3></div><p class="d">${sp.d}</p></div>${body}`);
  }

  function openPlayer(p) {
    const pl = st.players[p], list = ZB.owned(st, p);
    const rows = list.map((i) => row(i, SPACES[i].t === 'park' ? '国家公园' : REGIONS[SPACES[i].g].n + '，' + LEVELS[st.level[i]], `<span class="val">${money(ZB.toll(st, i))}</span>`)).join('');
    let body;
    if (pl.out) body = '<p>已经破产出局。</p>';
    else {
      body = `<p>现金 <b class="n">${money(pl.cash)}</b>，连产业一共值 <b class="n">${money(ZB.worth(st, p))}</b>。</p>`
        + (list.length ? `<p class="fine">右边的数字是别人停下时要付的钱。</p><ul class="rows">${rows}</ul>` : '<p class="fine">还没有买下任何产业。</p>');
    }
    openSheet(`<h3 class="plain">${badge(p)}${SEATS[p].name}，${pl.ai ? '电脑玩家' : net.on && net.seats && net.seats[p] && net.seats[p].cid === net.cid ? '你' : '真人玩家'}</h3>${body}`);
  }

  function openRaise(w) {
    const p = w.p, pl = st.players[p], lack = w.amt - pl.cash;
    const rows = ZB.owned(st, p).map((i) => {
      const lv = st.level[i];
      return row(i, SPACES[i].t === 'park' ? '国家公园' : LEVELS[lv], `<button type="button" class="btn" data-sell="${i}">${lv ? '拆一级' : '卖掉'} +${money(ZB.sellValue(st, i))}</button>`);
    }).join('');
    const whom = typeof w.to === 'number' ? `付给 ${who(w.to)} ` : '付 ';
    openSheet(`<h3 class="plain">${badge(p)}${SEATS[p].name}的钱不够</h3><p>要${whom}<b class="n">${money(w.amt)}</b>，手上只有 <b class="n">${money(pl.cash)}</b>，还差 <b class="n">${money(lack)}</b>。</p><p class="fine">卖掉或拆掉一些产业来凑钱，凑够了会自动付款。</p><ul class="rows">${rows}</ul>`, true);
  }

  // The board shows pictures, not names, so the whole route is also there to read: every stop in travel order.
  function openStops() {
    const s = view, b = { owner: s.owner, level: s.level, mode: s.mode };
    const rows = SPACES.map((sp, i) => {
      const own = ZB.ownable(i), o = own ? s.owner[i] : -1, park = sp.t === 'park';
      const kind = sp.t === 'city' ? REGIONS[sp.g].n : park ? '国家公园' : DECK[sp.t] ? DECK[sp.t].tab : sp.t === 'fun' ? '小游戏' : sp.s || sp.st;
      const sub = o >= 0 ? `${kind}，${SEATS[o].name}的${park ? '公园' : LEVELS[s.level[i]]}` : kind;
      const right = !own ? '' : o < 0 ? `<span class="val">${money(price(i, s))}</span>` : `<span class="val"><b class="pn" style="--pc:var(--p${o})">${money(ZB.toll(b, i))}</b></span>`;
      const g = sp.g ? `var(--${sp.g})` : park ? 'var(--park)' : DECK[sp.t] ? DECK[sp.t].g : sp.t === 'fun' ? 'var(--fun)' : 'var(--paint)';
      return `<li class="tap" style="--g:${g}"><button type="button" class="rowbtn" data-space="${i}"><span class="pv">${art(i)}</span><span class="nm">${sp.road ? `${sp.n}（${sp.road}）` : sp.n}<small>${sub}</small></span>${right}</button></li>`;
    }).join('');
    openSheet(`<h3 class="plain">全部站点</h3><p class="fine">按出发后经过的顺序排列。右边的数字，没有主人时是售价，有主人时是过路费。点一行看大图和详情。</p><ol class="rows">${rows}</ol>`);
  }

  // the duel numbers in the rules come from the engine, so the text never goes stale
  function rulesHTML() {
    const D = ZB.DUEL || {}, c = D.multCost || {};
    const cbLap = (r) => { try { return ZB.newGame({ mode: 'duel', players: [{ name: 'a' }, { name: 'b' }], rounds: r }).comebackLap; } catch (err) { return 0; } };
    const fr = (r) => (ZB.finalRounds ? ZB.finalRounds(r) : 3);
    const v = { e0: D.energy0, eTurn: D.energyTurn, eMax: D.energyMax, m2: c[2], m3: c[3], m5: c[5], potUp: D.potUp, f20: fr(20), f30: fr(30), f40: fr(40),
      fToll: D.finalToll, fLap: D.finalLap, fine: D.finalSnowFine, cbPct: Math.round((D.comeback || 0.8) * 100), cbGap: D.comebackGap, cbE: D.comebackEnergy,
      cb20: cbLap(20), cb30: cbLap(30), cb40: cbLap(40), lap: D.lap || RULES.lap, seat: D.seatBonus != null ? D.seatBonus : RULES.seatBonus, rCost: D.reactCost, rK: D.reactFactor };
    return $('rules').innerHTML.replace(/\{\{(\w+)\}\}/g, (m, k) => (v[k] == null ? '?' : typeof v[k] === 'number' && v[k] >= 1000 ? Number(v[k]).toLocaleString('en-US') : v[k]));
  }
  function openRules() {
    openSheet(rulesHTML());
  }

  function openMenu() {
    openSheet(`<h3 class="plain">菜单</h3><div class="stack">
      <button type="button" class="btn" data-act="stops">看全部站点</button>
      <button type="button" class="btn" data-act="log">看全部记录</button>
      <button type="button" class="btn" data-act="rules">怎么玩</button>
      <button type="button" class="btn" data-act="quit">结束这一局</button></div>`);
  }

  sheetBody.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.sell !== undefined) {
      if (busy || !st || !st.wait || st.wait.k !== 'raise' || decider(st.wait.p) !== 'me') return;
      // the sheet stays open (and is redrawn by ask) while there is still money to raise
      sheetBody.querySelectorAll('[data-sell]').forEach((b) => { b.disabled = true; });
      dispatch({ type: 'sell', i: +t.dataset.sell });
      return;
    }
    if (t.dataset.space !== undefined) { openSpace(+t.dataset.space); return; }
    if (t.dataset.g !== undefined || t.dataset.ans !== undefined) {
      const w = st && st.wait;
      if (busy || !w || decider(w.p) !== 'me') return;
      sheetBody.querySelectorAll('.game button').forEach((b) => { b.disabled = true; });
      if (t.dataset.ans !== undefined && w.k === 'quiz') dispatch({ type: 'answer', a: +t.dataset.ans });
      else if (t.dataset.g === 'spin' && w.k === 'wheel') dispatch({ type: 'spin' });
      else if (w.k === 'hilo') dispatch({ type: 'hilo', g: t.dataset.g });
      return;
    }
    const act = t.dataset.act;
    if (act === 'stops') openStops();
    else if (act === 'log') openSheet(`<h3 class="plain">全部记录</h3><ol class="biglog">${history.slice().reverse().map((h) => `<li>${h}</li>`).join('')}</ol>`);
    else if (act === 'rules') openRules();
    else if (act === 'quit') openSheet(`<h3 class="plain">${net.want ? '离开这个房间吗' : '结束这一局吗'}</h3><p>${net.want ? '你的位置会由电脑接着玩。' : '现在的进度不会保留。'}</p><div class="stack"><button type="button" class="btn main" data-act="quit-yes">结束，回到开始</button><button type="button" class="btn" data-act="close">接着玩</button></div>`);
    else if (act === 'quit-yes') { clearSave(); closeSheet(); if (net.want) leaveRoom(); else showLobby(); }
    else if (act === 'close') closeSheet();
    else if (act === 'new-yes') { closeSheet(); clearSave(); newGame(); }
  });
  $('sheet-bg').addEventListener('click', softClose);
  sheetX.addEventListener('click', closeSheet);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') softClose(); });

  // ------------------------------------------------------------------ board and strip taps
  board.addEventListener('click', (e) => {
    const c = e.target.closest('.cell');
    if (!c) return;
    const i = +c.dataset.i;
    if (pick) {
      // a preview of someone else's choice is only to look at
      if (pick.preview || !st || !st.wait || decider(st.wait.p) !== 'me') return;
      if (pick.opts.indexOf(i) < 0) return;
      pick.sel = i;
      cells.forEach((x, k) => x.classList.toggle('sel', k === i));
      if (pick.kind === 'raid') signRaid(i, view);
      else signSpace(i, view, winsWith(view, st.wait.p, i) && view.owner[i] < 0 ? `<b class="win">飞过去买下就垄断获胜!</b> ${SPACES[i].d}` : undefined);
      fx('sfx', 'tick');
      pickButtons();
      return;
    }
    openSpace(i);
  });
  crew.addEventListener('click', (e) => {
    const c = e.target.closest('.chip');
    if (c && st) openPlayer(+c.dataset.p);
  });
  speedBtn.addEventListener('click', () => { setFast(!fast); save(); });
  // sound: on unless turned off here (FX keeps it quiet until the first tap anyway)
  const muteBtn = $('t-mute');
  const setMute = (on) => {
    fx('setMuted', !!on);
    muteBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    muteBtn.setAttribute('aria-label', on ? '打开声音' : '关掉声音');
    try { localStorage.setItem('zbmg.mute', on ? '1' : '0'); } catch (err) { /* fine */ }
  };
  let muted0 = false;
  try { muted0 = localStorage.getItem('zbmg.mute') === '1'; } catch (err) { /* fine */ }
  setMute(muted0);
  muteBtn.addEventListener('click', () => { const on = muteBtn.getAttribute('aria-pressed') !== 'true'; setMute(on); if (!on) fx('sfx', 'coin'); });
  if (reduced) fx('setReduced', true);
  $('t-menu').addEventListener('click', openMenu);
  $('t-stops').addEventListener('click', openStops);

  // ------------------------------------------------------------------ online play
  // One device (the host, the room's longest-standing member) runs the rules and the computer players, and sends
  // everyone what happened together with the new state. The others send it their moves. The server relays, and keeps
  // the latest state so anyone who reconnects, or opens the link mid-game, catches up.
  const ONLINE = true;
  const SERVER = (() => {
    let q = null;
    try { q = new URLSearchParams(location.search).get('server'); } catch (err) { /* no query */ }
    if (q && /^[a-z0-9.-]+(:\d+)?$/i.test(q)) return q;
    return /(^|\.)cuven\.us$/.test(location.hostname) ? location.host : 'mp.cuven.us';
  })();
  const GONE_MS = 30000;
  const net = { gone: {}, seen: null, on: false, want: false, ws: null, code: '', cid: '', name: '', host: '', members: [], seats: null, seq: 0, queue: [], inbox: [], retry: 0, timer: 0 };
  const names0 = SEATS.map((x) => x.name);
  const cleanName = (x) => String(x || '').replace(/[^\p{L}\p{N}_ -]/gu, '').trim().slice(0, 8);
  try {
    net.cid = sessionStorage.getItem('zbmg.cid') || '';
    if (!net.cid) { net.cid = Math.random().toString(36).slice(2, 12); sessionStorage.setItem('zbmg.cid', net.cid); }
    net.name = cleanName(localStorage.getItem('zbmg.name'));
  } catch (err) { net.cid = net.cid || Math.random().toString(36).slice(2, 12); }
  const amHost = () => net.on && net.host === net.cid;
  const present = (cid) => net.members.some((m) => m.cid === cid);
  // Who makes player p's decision: 'me' on this device, 'ai' played by this device, 'away' on another device.
  function decider(p) {
    if (!net.on || !net.seats) return st.players[p].ai ? 'ai' : 'me';
    const s = net.seats[p] || { ai: true };
    if (s.cid && s.cid === net.cid) return 'me';
    if (s.ai) return amHost() ? 'ai' : 'away';
    // the host plays for anyone who has dropped out, after a short grace in case they are only reloading
    if (!present(s.cid)) return amHost() && Date.now() - (net.gone[s.cid] || 0) > GONE_MS ? 'ai' : 'away';
    return 'away';
  }
  // who is in their seat: a player who drops out is marked on their panel, and everyone is told
  // this device has no seat in the game: it only watches
  const watching = () => !!(net.on && net.seats && !net.seats.some((x) => x && x.cid === net.cid));
  function seatPresence(wasHere) {
    if (!net.seats || !st) return;
    net.seats.forEach((x, p) => {
      if (!x || !x.cid || x.cid === net.cid) return;
      const here = present(x.cid);
      if (!here && !net.gone[x.cid]) {
        net.gone[x.cid] = Date.now();
        // when the grace is over the computer takes the seat: make sure the game moves on then
        const cid = x.cid, id = run;
        setTimeout(() => { if (id === run && net.gone[cid] && st && !st.over && !busy && amHost() && st.wait) step(); }, GONE_MS + 200);
      }
      if (here) delete net.gone[x.cid];
      if (chips[p]) chips[p].classList.toggle('off', !here);
      if (wasHere[p] !== undefined && wasHere[p] !== here && frame.dataset.mode === 'play') {
        say(here ? `${who(p)} 回来了。` : `${who(p)} 离线了，暂时由电脑代打。`);
        fx('toast', { title: here ? '回来了' : '离线了，电脑代打', items: [], tone: here ? 'blue' : 'red', who: { name: SEATS[p].name, color: `var(--p${p})` } });
      }
    });
  }
  function send(m) {
    try { if (net.ws && net.ws.readyState === 1) net.ws.send(JSON.stringify(m)); } catch (err) { /* reconnecting */ }
  }
  function broadcast(evs, start, extra) {
    net.seq++;
    send(Object.assign({ t: 'ev', evs, st, seq: net.seq, seats: net.seats, start: !!start }, extra || {}));
  }
  // seat names follow the people in them
  function nameSeats(seats) {
    SEATS.forEach((x, p) => { x.name = seats && seats[p] && seats[p].cid ? cleanName(seats[p].name) || names0[p] : names0[p]; });
  }
  const cleanSeats = (seats) => (Array.isArray(seats) ? seats.slice(0, 4).map((x) => (x && x.cid ? { cid: String(x.cid).slice(0, 24), name: cleanName(x.name) } : { ai: true })) : null);

  function connect() {
    clearTimeout(net.timer);
    const proto = /^(localhost|127\.)/.test(SERVER) ? 'ws' : 'wss';
    let ws;
    try { ws = new WebSocket(`${proto}://${SERVER}/room/${net.code}?cid=${encodeURIComponent(net.cid)}&name=${encodeURIComponent(net.name)}`); }
    catch (err) { roomNote('连不上联机服务器。'); return; }
    net.ws = ws;
    ws.onopen = () => { net.on = true; net.retry = 0; };
    ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch (err) { return; } onMessage(m); };
    ws.onclose = () => {
      if (net.ws !== ws) return;
      net.ws = null;
      if (!net.want) return;
      net.retry++;
      say(net.retry > 1 ? '还在重新连接联机服务器…' : '和联机服务器断开了，正在重新连接…');
      net.timer = setTimeout(connect, Math.min(8000, 500 * 2 ** net.retry));
    };
  }

  function onMessage(m) {
    if (m.t === 'members') {
      const was = net.host;
      const before = st && st.wait && net.seats ? decider(st.wait.p) : '';
      const wasHere = net.seats ? net.seats.map((x) => !!(x && x.cid && present(x.cid))) : [];
      net.members = (Array.isArray(m.list) ? m.list : []).slice(0, 12).map((x) => ({ cid: String(x.cid), name: cleanName(x.name) }));
      net.host = String(m.host || '');
      seatPresence(wasHere);
      const changed = !!(st && st.wait && net.seats && decider(st.wait.p) !== before);
      if (frame.dataset.mode === 'lobby') {
        if (!net.greeted && net.members.length) {
          net.greeted = true;
          roomNote(amHost() ? `房间 ${net.code} 建好了。点“复制邀请”把链接发给朋友，或者告诉他们房间号。` : `已进入房间 ${net.code}，等房主开始。`);
        }
        syncLobby(); lobbyButtons();
      }
      else if (st && !st.over && was !== net.host && amHost()) { net.newHost = true; if (!busy) { say('你现在是房主，由你的设备接着运行这一局。'); net.newHost = false; step(); } }
      else if (st && !st.over && !busy && amHost() && changed) step(); // a seated player dropped out or came back (spectators change nothing)
    } else if (m.t === 'cfg' && !amHost()) {
      const c = m.cfg || {};
      cfg = { mode: c.mode === 'duel' ? 'duel' : 'classic', n: [2, 3, 4].includes(c.n) ? c.n : cfg.n, humans: cfg.humans, rounds: [20, 30, 50, 0].includes(c.rounds) ? c.rounds : cfg.rounds,
        opp: cfg.opp, drounds: D_OPTS.includes(c.drounds) ? c.drounds : cfg.drounds };
      if (frame.dataset.mode === 'lobby') syncLobby();
    } else if (m.t === 'ev') {
      if (amHost() || typeof m.seq !== 'number' || m.seq <= net.seq) return;
      net.seq = m.seq;
      net.queue.push(m);
      if (!busy) pump();
    } else if (m.t === 'snap') {
      // catching up after joining or reconnecting
      if (!m.st || typeof m.seq !== 'number') return;
      if (st && frame.dataset.mode !== 'lobby' && m.seq <= net.seq) return;
      net.seq = m.seq;
      net.queue = [];
      net.seats = cleanSeats(m.seats);
      nameSeats(net.seats);
      enter(m.st, watching() ? `你在观战房间 ${net.code}。` : '已连上这一局。');
      if (st.over) showOver(); else { signTurn(st.wait ? st.wait.p : st.cur, false, view); step(); }
    } else if (m.t === 'act') {
      if (!amHost()) return;
      if (m.a && m.a.type === 'seen') {
        const seat = st && st.wait && net.seats && net.seats[st.wait.p];
        if (seat && seat.cid === String(m.from || '') && m.seq === net.seq) {
          net.seen = { seq: net.seq, at: Date.now() };
          if (!busy && decider(st.wait.p) === 'away' && isDuel()) hostClock(st.wait, true);
        }
        return;
      }
      net.inbox.push({ a: m.a, from: String(m.from || '') });
      if (!busy) drain();
    } else if (m.t === 'reset') {
      if (frame.dataset.mode !== 'lobby') { net.queue = []; showLobby(); }
    } else if (m.t === 'error') {
      roomNote(m.x === 'full' ? '这个房间人满了。' : '联机服务器拒绝了这次连接。');
      leaveRoom();
    }
  }

  // a batch of what happened, from the host
  function pump() {
    if (busy || !net.queue.length) return;
    const m = net.queue.shift();
    const seats = cleanSeats(m.seats);
    if (seats) { net.seats = seats; nameSeats(seats); }
    let first = false;
    if (m.start || frame.dataset.mode === 'lobby' || !st) {
      enter(m.st, '大家从肯尼迪机场出发。');
      sweep();
      first = !!m.start;
    } else st = m.st;
    if (typeof m.timeout === 'number' && SEATS[m.timeout]) say(`${who(m.timeout)} 超时，电脑代为决定。`);
    if (first) { const id = run, evs = Array.isArray(m.evs) ? m.evs : []; opening().then(() => { if (id === run) playEvents(evs); }); return; }
    playEvents(Array.isArray(m.evs) ? m.evs : []);
  }

  // the host applies a guest's move when it is that guest's turn
  function drain() {
    if (busy || !st || st.over || !st.wait) return;
    const w = st.wait, seat = net.seats && net.seats[w.p];
    while (net.inbox.length) {
      const it = net.inbox.shift();
      if (!seat || it.from !== seat.cid || !it.a || typeof it.a !== 'object') continue;
      stopClock();
      const auto = !!it.a.auto;
      const a = Object.assign({}, it.a); delete a.auto;
      const evs = ZB.act(st, a);
      if (auto && evs.length) say(`${who(w.p)} 超时，电脑代为决定。`);
      broadcast(evs, false, auto && evs.length ? { timeout: w.p } : null); // even an empty answer tells the guest to look again
      playEvents(evs);
      return;
    }
  }

  // ----- the room in the lobby
  function syncRoom() {
    const duel = cfg.mode === 'duel';
    const ppl = net.members.slice(0, duel ? 2 : 4), n = duel ? 2 : cfg.n;
    if (!duel && cfg.n < ppl.length) cfg.n = Math.min(4, Math.max(2, ppl.length));
    lobby.querySelectorAll('input').forEach((i) => { i.disabled = !amHost() || (i.name === 'n' && +i.value < ppl.length) || (i.name === 'mode' && i.value === 'duel' && net.members.length > 2); });
    lobby.dataset.mode = cfg.mode;
    $('m-' + cfg.mode).checked = true;
    $('n' + cfg.n).checked = true;
    $('r' + cfg.rounds).checked = true;
    if (!D_OPTS.includes(cfg.drounds)) cfg.drounds = D_DEF;
    $('d' + cfg.drounds).checked = true;
    lobby.querySelector('#lab-h').parentElement.hidden = true;
    lobby.querySelector('#lab-o').parentElement.hidden = true;
    let line = lobby.querySelector('.room');
    if (!line) { line = document.createElement('div'); line.className = 'room'; lobby.querySelector('.modes').after(line); }
    const others = ppl.length < n ? `，另有 ${n - ppl.length} 位电脑玩家` : '';
    const watch = duel && net.members.length > 2 ? `，${net.members.length - 2} 人观战` : '';
    line.innerHTML = `<b>房间 ${net.code}</b><span>${net.on ? `${ppl.length} 人在线${others}${watch}` : '正在连接…'}</span>`;
    const seats = Array.from({ length: n }, (_, p) => (ppl[p] ? { cid: ppl[p].cid, name: ppl[p].name } : { ai: true }));
    nameSeats(seats);
    buildCrew(seats.map((x) => ({ ai: !!x.ai })), duel);
    lobbyRounds();
    chips.forEach((c, p) => { if (seats[p].cid === net.cid) c.querySelector('.who').insertAdjacentHTML('beforeend', '<i class="me">你</i>'); });
    render(previewSnap(n, duel));
  }
  function roomButtons() {
    const invite = { t: '复制邀请', go: copyInvite };
    if (amHost()) buttons([{ t: net.members.length > 1 ? '开始游戏' : '等朋友加入', main: true, cta: net.members.length > 1, off: net.members.length < 2, go: startOnline }, invite, { t: '离开', go: leaveRoom }]);
    else buttons([{ t: net.on ? '等房主开始' : '正在连接', main: true, off: true, go: () => {} }, invite, { t: '离开', go: leaveRoom }]);
  }
  function roomNote(text) { logEl.innerHTML = ''; say(text); }
  function inviteLink() { return `${location.origin}${location.pathname}${location.search}#room-${net.code}`; }
  async function copyInvite() {
    const link = inviteLink();
    try { await navigator.clipboard.writeText(link); roomNote(`邀请链接已复制，发给朋友打开就能加入。房间号 ${net.code}。`); }
    catch (err) { roomNote(`复制没有成功，把房间号 ${net.code} 告诉朋友，或者发这个链接：${link}`); }
  }

  function startOnline() {
    if (!amHost()) return;
    const duel = cfg.mode === 'duel';
    const ppl = net.members.slice(0, duel ? 2 : 4);
    if (ppl.length < 2) return;
    const n = duel ? 2 : Math.max(cfg.n, ppl.length);
    net.seats = Array.from({ length: n }, (_, p) => (ppl[p] ? { cid: ppl[p].cid, name: ppl[p].name } : { ai: true }));
    nameSeats(net.seats);
    net.queue = []; net.inbox = [];
    const players = net.seats.map((x, p) => ({ name: names0[p], ai: !!x.ai }));
    enter(ZB.newGame(duel ? { mode: 'duel', players, rounds: cfg.drounds } : { players, rounds: cfg.rounds }), duel ? '双人对决开始，从肯尼迪机场出发。' : '大家从肯尼迪机场出发。');
    sweep();
    const evs = ZB.begin(st);
    broadcast(evs, true);
    const id = run;
    opening().then(() => { if (id === run) playEvents(evs); });
  }

  function joinRoom(code) {
    net.code = code;
    try { sessionStorage.setItem('zbmg.room', code); } catch (err) { /* fine */ }
    net.want = true; net.on = false; net.greeted = false; net.seq = 0; net.seats = null; net.queue = []; net.inbox = []; net.members = []; net.host = '';
    try { window.history.replaceState(null, '', '#room-' + code); } catch (err) { /* hash is a convenience */ }
    closeSheet();
    showLobby();
    roomNote(`正在进入房间 ${code}…`);
    connect();
  }
  function leaveRoom() {
    net.want = false; net.on = false;
    try { sessionStorage.removeItem('zbmg.room'); } catch (err) { /* fine */ }
    clearTimeout(net.timer);
    const ws = net.ws; net.ws = null;
    try { if (ws) ws.close(1000, 'bye'); } catch (err) { /* already closed */ }
    net.seats = null; net.members = []; net.host = '';
    nameSeats(null);
    lobby.querySelector('.room')?.remove();
    lobby.querySelector('#lab-h').parentElement.hidden = false;
    lobby.querySelectorAll('input').forEach((i) => { i.disabled = false; });
    try { window.history.replaceState(null, '', location.pathname + location.search); } catch (err) { /* same */ }
    showLobby();
  }

  function openOnline(code) {
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    openSheet(`<h3 class="plain">联机对战</h3><p class="fine">和朋友在各自的手机上一起玩。一个人建房间，把邀请链接或四位房间号发给其他人。人不够四个时，空位可以由电脑补上。</p>
      <label class="field"><span>你的名字</span><input id="nm" maxlength="8" autocomplete="nickname" placeholder="最多 8 个字" value="${net.name}"></label>
      <div class="stack"><button type="button" class="btn${typeof code === 'string' && code ? '' : ' main'}" data-act="create">新建房间</button></div>
      <label class="field"><span>房间号</span><input id="rc" maxlength="4" autocapitalize="characters" autocomplete="off" placeholder="例如 K7PX" value="${typeof code === 'string' ? code : ''}"></label>
      <div class="stack"><button type="button" class="btn${typeof code === 'string' && code ? ' main' : ''}" data-act="join">${typeof code === 'string' && code ? `回到房间 ${code}` : '加入房间'}</button></div>
      <p class="fine" id="ol-msg"></p>`);
    const go = (c) => {
      const nm = cleanName(sheetBody.querySelector('#nm').value);
      if (!nm) { sheetBody.querySelector('#ol-msg').textContent = '先填一个名字，朋友才认得出你。'; return; }
      net.name = nm;
      try { localStorage.setItem('zbmg.name', nm); } catch (err) { /* fine */ }
      joinRoom(c);
    };
    sheetBody.querySelector('[data-act="create"]').onclick = () => go(Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join(''));
    sheetBody.querySelector('[data-act="join"]').onclick = () => {
      const c = sheetBody.querySelector('#rc').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (c.length !== 4) { sheetBody.querySelector('#ol-msg').textContent = '房间号是四位字母或数字。'; return; }
      go(c);
    };
  }

  // ------------------------------------------------------------------ lobby, start, finish
  const lineup = () => (cfg.mode === 'duel'
    ? [{ name: SEATS[0].name, ai: false }, { name: SEATS[1].name, ai: cfg.opp !== 'hot' }]
    : Array.from({ length: cfg.n }, (_, i) => ({ name: SEATS[i].name, ai: i >= cfg.humans })));
  // what the board shows before a game starts
  function previewSnap(n, duel) {
    const z = {
      cash: Array.from({ length: n }, (_, i) => RULES.startCash + i * RULES.seatBonus),
      pos: new Array(n).fill(0), skip: new Array(n).fill(0), out: new Array(n).fill(false), shield: new Array(n).fill(0),
      owner: new Array(N).fill(-1), level: new Array(N).fill(0), pot: RULES.potSeed, cur: -1, round: 0,
    };
    if (duel) {
      const D = ZB.DUEL || {};
      z.cash = Array.from({ length: n }, (_, i) => (D.startCash || RULES.startCash) + i * (D.seatBonus != null ? D.seatBonus : RULES.seatBonus));
      z.energy = new Array(n).fill(D.energy0 || 5); z.bounties = []; z.mode = 'duel';
    }
    return z;
  }

  function lobbyButtons() {
    if (net.want) { roomButtons(); return; }
    const how = { t: '怎么玩', go: openRules };
    const saved = loadSave();
    if (saved) {
      const g = saved.st, what = g.mode === 'duel' ? `双人对决 第 ${g.round}/${g.rounds} 回合` : `经典 第 ${g.round}${g.rounds ? '/' + g.rounds : ''} 回合`;
      buttons([
        { t: `继续上一局<small class="sub">${what}</small>`, main: true, cta: true, go: () => { const d = loadSave(); if (d) resume(d); else lobbyButtons(); } },
        { t: '新的一局', go: confirmNew }, how]);
    } else buttons([{ t: '出发', main: true, cta: true, go: newGame }].concat(ONLINE ? [{ t: '联机', go: openOnline }] : [], [how]));
  }

  // a new game replaces the saved one: ask first
  function confirmNew() {
    openSheet(`<h3 class="plain">开始新的一局吗</h3><p>上一局还没下完，开新局会把它覆盖掉。</p><div class="stack"><button type="button" class="btn main" data-act="new-yes">开新局</button><button type="button" class="btn" data-act="close">留着上一局</button></div>`);
  }
  function syncLobby() {
    if (net.want) { syncRoom(); return; }
    cfg = Object.assign({ mode: 'classic', opp: 'ai', drounds: D_DEF }, cfg);
    if (!D_OPTS.includes(cfg.drounds)) cfg.drounds = D_DEF;
    if (cfg.humans > cfg.n) cfg.humans = cfg.n;
    lobby.querySelectorAll('input[name="h"]').forEach((i) => { i.disabled = +i.value > cfg.n; });
    lobby.dataset.mode = cfg.mode;
    lobby.querySelector('#lab-o').parentElement.hidden = false;
    $('m-' + cfg.mode).checked = true;
    $('n' + cfg.n).checked = true;
    $('h' + cfg.humans).checked = true;
    $('r' + cfg.rounds).checked = true;
    $('o-' + cfg.opp).checked = true;
    $('d' + cfg.drounds).checked = true;
    const duel = cfg.mode === 'duel', n = duel ? 2 : cfg.n;
    buildCrew(lineup(), duel);
    render(previewSnap(n, duel));
    frame.dataset.final = '';
    lobbyRounds();
  }
  // before a game, the duel's round counter shows how long it will be
  function lobbyRounds() {
    const vs = $('vs');
    if (!vs) return;
    vs.querySelector('.vs-l').textContent = '共';
    vs.querySelector('.vs-n span').textContent = cfg.drounds;
    vs.querySelector('.vs-r').textContent = '回合';
  }

  // a face-off or tally still on screen goes when the game it belongs to goes
  function clearOverlays() { document.querySelectorAll('.fx-tally, .fx-vs').forEach((el) => el.remove()); }
  function showLobby() {
    run++;
    clearOverlays();
    st = null;
    busy = false;
    endPick();
    frame.dataset.final = '';
    here(-1);
    frame.dataset.mode = 'lobby';
    frame.dataset.watch = '';
    post.hidden = true;
    post.innerHTML = '';
    signKey = '';
    logEl.innerHTML = pitchHTML;
    lobby.hidden = false;
    bountiesEl.hidden = true; bountiesEl.innerHTML = ''; bountiesEl.dataset.k = '';
    stopClock(); closeVictory();
    syncLobby();
    lobbyButtons();
  }

  lobby.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'n') cfg.n = +t.value;
    else if (t.name === 'h') cfg.humans = +t.value;
    else if (t.name === 'r') cfg.rounds = +t.value;
    else if (t.name === 'mode') cfg.mode = t.value === 'duel' ? 'duel' : 'classic';
    else if (t.name === 'o') cfg.opp = t.value === 'hot' ? 'hot' : 'ai';
    else if (t.name === 'd') cfg.drounds = +t.value;
    if (net.want && amHost()) send({ t: 'cfg', cfg });
    syncLobby();
  });

  function enter(game, note) {
    run++;
    busy = false;
    endPick();
    closeSheet();
    st = game;
    history = [];
    signKey = '';
    logEl.innerHTML = '';
    frame.dataset.mode = 'play';
    frame.dataset.watch = watching() ? '1' : '';
    lobby.hidden = true;
    post.hidden = false;
    here(-1);
    stopClock(); closeVictory();
    frame.dataset.final = '';
    bountiesEl.innerHTML = ''; bountiesEl.dataset.k = '';
    buildCrew(st.players, st.mode === 'duel');
    bountiesEl.hidden = st.mode !== 'duel';
    comeback = [false, false]; shownRound = st.round || 0; lastMult = [1, 1]; multShown = [false, false]; mpShown = [false, false]; lastShown = [false, false];
    if (autoFast) { autoFast = false; setFast(false); } // the speed-up after the last person went bankrupt was for that game only
    if (!keepStats) stats = newStats(st.players.length);
    keepStats = false;
    render(ZB.snap(st));
    setRound(view);
    // the dice lie as they were last thrown
    [0, 1].forEach((k) => { const v = st.dice && st.dice[k]; setDie(k, v >= 1 && v <= 6 ? v : k ? 3 : 5); });
    buttons([]);
    say(note);
  }

  let keepStats = false, autoFast = false;
  function newGame() {
    clearOverlays();
    const duel = cfg.mode === 'duel';
    enter(ZB.newGame(duel ? { mode: 'duel', players: lineup(), rounds: cfg.drounds } : { players: lineup(), rounds: cfg.rounds }), duel ? '双人对决开始，从肯尼迪机场出发。' : '大家从肯尼迪机场出发。');
    sweep();
    const id = run;
    opening().then(() => { if (id === run) playEvents(ZB.begin(st)); });
  }
  // a duel opens with a face-off: both players slide in, VS, the length of the match
  function opening() {
    if (!isDuel() || reduced) return Promise.resolve();
    busy = true;
    const side = (p) => ({ name: SEATS[p].name, color: `var(--p${p})`, html: badge(p) });
    const mins = { 20: 10, 30: 20, 40: 25 }[st.rounds];
    return upTo(fx('versus', { left: side(0), right: side(1), sub: `${st.rounds} 回合${mins ? ` · 约 ${mins} 分钟` : ''}` }), 2000).then(() => { busy = false; });
  }

  function resume(d) {
    if (d.cfg) cfg = d.cfg;
    setFast(!!d.fast);
    clearTimeout(sweepTimer);
    board.classList.remove('sweep');
    if (Array.isArray(d.stats) && d.stats.length === d.st.players.length) { stats = d.stats; keepStats = true; }
    enter(d.st, '接着上一局继续。');
    signTurn(st.wait ? st.wait.p : st.cur, false, view);
    step();
  }

  function showOver() {
    const o = st.over, win = o.rank[0].p;
    const best = Math.max(1, ...o.rank.map((r) => r.worth));
    clearSave();
    here(-1);
    chips.forEach((c) => c.classList.remove('cur'));
    frame.dataset.mode = 'over';
    chips.forEach((c) => c.classList.remove('mp'));
    cells.forEach((c) => c.classList.remove('mpc'));
    // the winner's card shows the best thing they own, with everyone's final worth beside it
    const mine = ZB.owned(st, win).sort((a, b) => ZB.toll(st, b) - ZB.toll(st, a));
    const rows = o.rank.map((r, k) =>
      `<li style="--pc:var(--p${r.p});--w:${r.out ? 0 : Math.round((r.worth / best) * 100)}%"><span class="place">${k + 1}</span><span>${SEATS[r.p].name}</span><span class="amt">${r.out ? '破产' : money(r.worth)}</span></li>`).join('');
    const finalSign = () => setSign({
      kind: 'turn', g: 'var(--card)', b: `var(--p${win})`, tab: '旅行结束', title: `${SEATS[win].name}赢了`, pic: mine.length ? mine[0] : st.players[win].pos, badge: badge(win),
      html: `<ol class="rank" aria-label="${o.why === 'last' ? '其他人都破产了' : `走完 ${st.round} 回合，按现金加产业排名`}">${rows}</ol>`,
    });
    // in a duel the result waits for the tally
    if (isDuel() && o.rank.length > 1 && !reduced) setSign({ kind: 'turn', g: 'var(--card)', b: 'var(--paint)', tab: '旅行结束', title: '结算中…', pic: st.players[win].pos, text: '两边的身家正在清点。' });
    else finalSign();
    let list;
    if (net.on) {
      list = amHost()
        ? [{ t: '再来一局', main: true, go: startOnline }, { t: '回到房间', go: () => { send({ t: 'reset' }); showLobby(); } }]
        : [{ t: '等房主开新局', main: true, off: true, go: () => {} }, { t: '离开房间', go: leaveRoom }];
    } else list = [{ t: '再来一局', main: true, go: newGame }, { t: '回到开始', go: showLobby }];
    // a duel settles with both worths counting up side by side and the margin stamped, then the card; the buttons
    // come with the card, so nothing can be pressed during the tally
    buttons([]);
    const id = run, done = () => { if (id === run && st && st.over) { finalSign(); buttons(list); showVictory(o, list); } };
    if (isDuel() && o.rank.length > 1 && !reduced) {
      const v = verdict(o), side = (p) => ({ name: SEATS[p].name, color: `var(--p${p})`, amount: v.worth(p) });
      upTo(fx('tally', { left: side(0), right: side(1), margin: Math.abs(v.margin), winner: v.tie ? null : v.win === 0 ? 'left' : 'right', stamp: v.stamp, title: '终局结算' }), 2400).then(done);
    } else done();
  }

  // ------------------------------------------------------------------ the victory screen
  let vic = null;
  function closeVictory() { if (vic) { vic.remove(); vic = null; } btns.style.visibility = ''; }
  // The game's stats: the engine keeps them in the state (the same on every device, kept across reloads); this
  // device's own count is the fallback for an older engine.
  function statsOf(p) {
    const e = st && st.stats && st.stats[p];
    if (e) return { tollIn: e.tollsIn || 0, best: e.biggest || 0, laps: e.laps || 0, bounty: e.bounties || 0, raid: e.raids || 0, blocks: e.blocks || 0, buyout: e.buyouts || 0, mult: e.maxMult || 1, reacts: e.reacts || 0, eng: true };
    return (stats && stats[p]) || newStats(st.players.length)[0];
  }
  // one verdict for the tally and the card: who won, by how much, and the word for it
  function verdict(o) {
    const worth = (p) => (o.worth && o.worth[p] != null ? o.worth[p] : (o.rank.find((r) => r.p === p) || {}).worth || 0);
    const win = o.rank[0].p, second = o.rank[1] ? o.rank[1].p : -1;
    const margin = second >= 0 ? worth(win) - worth(second) : 0;
    const tie = o.why === 'rounds' && second >= 0 && margin === 0;
    const close = o.why === 'rounds' && !tie && margin < Math.max(300, 0.08 * Math.max(worth(win), second >= 0 ? worth(second) : 0));
    const stamp = o.why === 'monopoly' ? '垄断' : o.why === 'last' ? '破产' : tie ? '平局' : close ? `险胜 ${money(margin)}` : `大胜 ${money(margin)}`;
    return { worth, win, second, margin, tie, close, stamp };
  }
  function showVictory(o, list) {
    closeVictory();
    const win = o.rank[0].p, duel = isDuel();
    const mine = st.players.map((q, p) => decider(p) === 'me');
    const seated = mine.some(Boolean), solo = mine.filter(Boolean).length === 1;
    const lost = seated && solo && !mine[win];
    const { worth, second, margin, tie, close } = verdict(o);
    // the ribbon says how it ended: a monopoly, a narrow or a big win, a narrow or a clear loss; a spectator sees 终局
    const rib = !seated ? '终局' : tie ? '平局' : o.why === 'monopoly' ? (lost ? '被垄断' : '垄断胜利') : lost ? (close ? '惜败' : '落败') : close ? '险胜' : o.why === 'last' ? '完胜' : '大胜';
    const why = o.why === 'monopoly' ? `垄断${(o.regions || []).map((g) => (REGIONS[g] ? REGIONS[g].n : g)).join('、')}，直接获胜` : o.why === 'last' ? (duel ? '对手破产，直接获胜' : '其他人都破产了')
      : `走完 ${st.round} 回合，${tie ? '身家完全相同' : second >= 0 ? (lost ? (close ? `只差 ${money(margin)}！` : `落后 ${money(margin)}`) : `领先 ${money(margin)}`) : '身家最高'}`;
    const best = Math.max(1, ...o.rank.map((r) => worth(r.p)));
    const z = st.players.map((q, p) => statsOf(p));
    const owned = (q) => ZB.owned(st, q).length;
    const rowsStat = [
      ['收过路费', (q) => money(z[q].tollIn)], ['最大一笔进账', (q) => money(z[q].best)], [o.why === 'rounds' ? '持有产业' : '最后的产业', (q) => owned(q) + ' 处'],
      ['经过起点', (q) => z[q].laps + ' 次'],
    ].concat(duel ? [['完成悬赏', (q) => z[q].bounty + ' 个'], ['拆迁成功', (q) => z[q].raid + ' 次'], ['强行收购', (q) => z[q].buyout + ' 次'], ['最高倍率', (q) => 'x' + z[q].mult]] : z[0].eng ? [] : [['旅行基金', (q) => money(z[q].pot || 0)]]);
    const order = o.rank.map((r) => r.p);
    const head = `<tr><th></th>${order.map((q) => `<th style="--pc:var(--p${q})">${badge(q)}<span>${SEATS[q].name}</span></th>`).join('')}</tr>`;
    const body = rowsStat.map(([t, f]) => `<tr><th>${t}</th>${order.map((q) => `<td>${f(q)}</td>`).join('')}</tr>`).join('');
    // a monopoly win is about regions, not money: a crown row first, worth second
    const crown = o.why === 'monopoly' ? `<div class="vic-crown">${(o.regions || []).map((g) => `<span style="--g:var(--${g})">${SVG.crown}${REGIONS[g] ? REGIONS[g].n : g}</span>`).join('')}</div>` : '';
    vic = document.createElement('div');
    vic.className = 'victory' + (lost ? ' lost' : '') + (seated ? '' : ' neutral');
    vic.setAttribute('role', 'dialog');
    vic.setAttribute('aria-label', `${SEATS[win].name}赢了`);
    vic.innerHTML = `<div class="vic-card" style="--pc:var(--p${win});--pd:var(--p${win}d)">`
      + `<div class="vic-rib"><span>${rib}</span></div>`
      + `<div class="vic-hero"><span class="vic-rays"></span>${badge(win)}</div>`
      + `<h2 class="vic-name">${SEATS[win].name}赢了</h2><p class="vic-why">${why}</p>${crown}`
      + `<ol class="vic-rank">${o.rank.map((r, k) => `<li style="--pc:var(--p${r.p});--w:${r.out ? 4 : Math.max(6, Math.round((worth(r.p) / best) * 100))}%"><span class="place">${k + 1}</span>${badge(r.p)}<span class="nm">${SEATS[r.p].name}</span><b class="amt" data-v="${r.out ? 0 : worth(r.p)}">${r.out ? '破产' : '$0'}</b></li>`).join('')}</ol>`
      + `<table class="vic-stats">${head}${body}</table>`
      + `<div class="vic-btns"></div></div>`;
    const bb = vic.querySelector('.vic-btns');
    list.concat([{ t: '看棋盘', go: closeVictory }]).forEach((b) => {
      const e = document.createElement('button');
      e.type = 'button';
      e.className = 'btn' + (b.main ? ' main' : '');
      e.innerHTML = b.t; e.disabled = !!b.off;
      e.addEventListener('click', () => { if (b.go !== closeVictory) closeVictory(); b.go(); });
      bb.appendChild(e);
    });
    document.body.appendChild(vic);
    // worth counts up, fireworks over the top
    vic.querySelectorAll('.vic-rank .amt').forEach((el, k) => { const v = +el.dataset.v; if (v > 0) setTimeout(() => { if (!fx('countTo', el, 0, v, { ms: 1200 })) el.textContent = money(v); }, 350 + k * 180); });
    // the page's own buttons hide under the card (they come back with 看棋盘)
    btns.style.visibility = 'hidden';
    fx('sfx', lost ? 'lose' : 'win');
    if (!lost && seated && !reduced) {
      setTimeout(() => fx('sfx', 'fanfare'), 500);
      const W = innerWidth, H = innerHeight;
      [[0.2, 0.22], [0.8, 0.2], [0.5, 0.12], [0.3, 0.35], [0.7, 0.33]].forEach(([x, y], k) => setTimeout(() => { if (vic) fx('fireworks', W * x, H * y, 2); }, 300 + k * 450));
      confetti(W / 2, H * 0.3, win, 70, 1.2);
    }
    const first = bb.querySelector('.btn.main:not(:disabled)') || bb.querySelector('.btn');
    if (first) first.focus({ preventScroll: true });
  }

  // ------------------------------------------------------------------ keeping a game between visits
  function save() {
    if (net.want) return; // an online game lives with the host and the server
    try {
      if (st && !st.over) localStorage.setItem(SAVE_KEY, JSON.stringify({ st, fast, cfg, stats }));
      else localStorage.removeItem(SAVE_KEY);
    } catch (err) { /* storage may be unavailable; the game still plays */ }
  }
  function clearSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch (err) { /* same */ }
  }
  function loadSave() {
    try {
      const d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      return d && d.st && d.st.v === 2 && !d.st.over && d.st.players && d.st.players.length ? d : null;
    } catch (err) { return null; }
  }

  sweepTimer = setTimeout(() => board.classList.remove('sweep'), 1700); // the page arrives with the opening sweep already running
  // ?debug: a read-only look at the replay state, for automated tests
  if (/[?&]debug\b/.test(location.search)) window.__zbui = () => ({ busy, run, seq: net.seq, queue: net.queue.length, inbox: net.inbox.length, host: amHost(), wait: st && st.wait, round: st && st.round, clock: clock.end ? clock.end - Date.now() : 0, ev: curEv, evFor: Date.now() - curAt, sheet: !sheet.hidden && sheetBody.textContent.slice(0, 30), fx: Array.from(document.querySelectorAll('[class^="fx-"]')).map((x) => x.className).slice(0, 6) });
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => (st && !st.over ? { st, fast, cfg } : { cfg }));
  const boot = (d) => {
    if (d && d.st && d.st.v === 2 && !d.st.over) resume(d);
    else {
      if (d && d.cfg) cfg = d.cfg;
      // a saved game waits in the lobby: show its settings, so 继续上一局 and the board agree
      const sv = loadSave();
      if (sv && sv.cfg) cfg = Object.assign({}, cfg, sv.cfg);
      showLobby();
    }
    // an invitation link opens the join sheet with its room filled in
    const m = ONLINE && /^#room-([A-Z0-9]{4})$/.exec(location.hash || '');
    // back in the same tab with a name already chosen: go straight back into the room
    let back = false;
    try { back = !!net.name && sessionStorage.getItem('zbmg.room') === m[1]; } catch (err) { back = false; }
    if (m && back) joinRoom(m[1]);
    else if (m) openOnline(m[1]);
  };
  if (hot && hot.ready) hot.ready(boot); else boot((hot && hot.data) || {});
})();

