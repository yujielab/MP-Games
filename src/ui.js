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
  const raw = (ms) => new Promise((r) => setTimeout(r, ms));
  // The board is laid out as it is seen from the start corner: ten stops across and seven down, start in the near
  // corner, the route leaving along the bottom row. Stops on the rim are one unit wide and one and a half deep.
  const cellOf = (i) => (i <= 9 ? [9 - i, 6] : i <= 15 ? [0, 15 - i] : i <= 24 ? [i - 15, 0] : [9, i - 24]);
  const sideOf = (c, r) => ((c === 0 || c === 9) && (r === 0 || r === 6) ? 'corner' : r === 6 ? 's-b' : r === 0 ? 's-t' : c === 0 ? 's-l' : 's-r');
  const lead = (n) => (n === 0 ? 0 : 0.5 + n), span = (n, last) => (n === 0 || n === last ? 1.5 : 1);

  let st = null;      // engine state; null while the lobby is showing
  let view = null;    // the snapshot currently drawn
  let cfg = { n: 3, humans: 1, rounds: 30 };
  let fast = false, busy = false, run = 0, pick = null, chips = [], history = [], lastFocus = null, signKey = '', sweepTimer = 0;
  const pause = (ms) => raw(fast ? ms * 0.35 : ms);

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
    speedBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    speedBtn.setAttribute('aria-label', on ? '让电脑恢复正常速度' : '让电脑走快一点');
  };

  // ------------------------------------------------------------------ drawing
  function buildCrew(list) {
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
    const b = { owner: s.owner, level: s.level };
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
      tops[i].setAttribute('aria-label', o < 0 ? `${sp.n}，没有主人，售价 ${money(sp.p)}` : `${sp.n}，${SEATS[o].name}的${park ? '公园' : LEVELS[s.level[i]]}，${park ? '门票' : '过路费'} ${money(ZB.toll(b, i))}`);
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
      c.classList.toggle('out', s.out[p]);
      c.setAttribute('aria-label', `${SEATS[p].name}，${s.out[p] ? '已破产' : `现金 ${money(now)}，${mine.length} 处产业${n ? `，${n} 张会员卡` : ''}`}`);
    });
    seatTokens(s);
  }

  function setRound(s) {
    rn.textContent = s.round;
    rt.textContent = st.rounds ? '/' + st.rounds : '';
    roundEl.setAttribute('aria-label', `第 ${s.round} 回合` + (st.rounds ? `，共 ${st.rounds} 回合` : ''));
    prog.hidden = !st.rounds;
    if (st.rounds) prog.firstElementChild.style.transform = `scaleX(${Math.min(1, s.round / st.rounds)})`;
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
    const sp = SPACES[i], b = { owner: s.owner, level: s.level }, en = english(i), text = note || sp.d;
    if (ZB.ownable(i)) {
      const o = s.owner[i], park = sp.t === 'park', fee = park ? '门票' : '过路费';
      const facts = o < 0
        ? `<span>售价 <b>${money(sp.p)}</b></span><span>${fee} <b>${money(park ? RULES.park[0] : ZB.cityToll(sp.p, 0, 1))}</b> 起</span>`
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
      case 'shield': return '得到一张会员卡';
      case 'fun': return '玩一局小游戏';
      case 'choice': return '二选一';
      case 'gamble': return `掷骰子，${c.need} 点以上赢 <b>${money(c.a)}</b>，否则输 <b>${money(c.lose)}</b>`;
    }
    return '';
  }
  const plain = (html) => html.replace(/<\/?b>/g, '');

  function buttons(list) {
    btns.innerHTML = '';
    list.forEach((b) => {
      const e = document.createElement('button');
      e.type = 'button';
      e.className = 'btn' + (b.main ? ' main' : '') + (b.cta ? ' cta' : '');
      e.innerHTML = b.t;
      e.disabled = !!b.off;
      e.addEventListener('click', b.go);
      btns.appendChild(e);
    });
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
  async function deed(p, i, s) {
    if (reduced) { await pause(900); return; }
    const sp = SPACES[i], park = sp.t === 'park', b = { owner: s.owner, level: s.level };
    const from = tops[i].getBoundingClientRect(), to = chips[p] && chips[p].getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'deed ' + tint(i);
    el.style.setProperty('--pc', `var(--p${p})`);
    el.style.setProperty('--pd', `var(--p${p}d)`);
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<span class="dh"><small>${park ? '国家公园' : REGIONS[sp.g].n}地契</small><b>${sp.n}</b></span><span class="pv">${art(i)}</span>`
      + `<span class="dl"><i>售价</i><b>${money(sp.p)}</b></span><span class="dl"><i>${park ? '门票' : '过路费'}</i><b>${money(ZB.toll(b, i))}</b></span>`
      + `<span class="who">${badge(p)}${SEATS[p].name}</span><span class="stamp">已购入</span>`;
    document.body.appendChild(el);
    const W = el.offsetWidth, H = el.offsetHeight, vw = innerWidth, vh = innerHeight;
    const at = (x, y, k, extra) => `translate(${Math.round(x - W / 2)}px,${Math.round(y - H / 2)}px) scale(${k})${extra || ''}`;
    const mid = [vw / 2, Math.min(vh * 0.42, vh - H / 2 - 20)];
    const end = to ? [to.left + to.width / 2, to.top + to.height / 2] : mid;
    const dur = fast ? 1100 : 2600;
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
  async function show(e) {
    const s = e.s, p = e.p;
    switch (e.t) {
      case 'turn':
        render(s); setRound(s); here(-1); signTurn(p, false, s);
        if (decider(p) !== 'me') { wait(p); await pause(300); } else buttons([]);
        break;
      case 'skip':
        signSpace(s.pos[p], s, `${who(p)} 还困在暴风雪里，这回合走不了。`);
        say(`${who(p)} 被暴风雪困住，这回合走不了。`);
        await pause(1200);
        break;
      case 'dice':
        await rollDice(e.d);
        say(`${who(p)} 掷出 ${e.d[0]} 和 ${e.d[1]}。`);
        break;
      case 'move':
        await walk(p, e.path);
        render(s); here(e.to); signSpace(e.to, s);
        await pause(380);
        break;
      case 'jump':
        await hop(p, e.to);
        render(s); here(e.to); signSpace(e.to, s);
        say(e.why === 'fly' ? `${who(p)} 搭火箭飞到${label(e.to)}。` : `${who(p)} 被送到阿拉斯加。`);
        await pause(500);
        break;
      case 'lap':
        render(s);
        say(`${who(p)} 经过起点，领到旅费 ${money(e.amt)}。`);
        await pause(520);
        break;
      case 'buy':
        render(s); pop(e.i);
        signSpace(e.i, s, `${who(p)} 买下了这里。`);
        say(`${who(p)} 花 ${money(e.amt)} 买下${label(e.i)}。`);
        await deed(p, e.i, s);
        await pause(300);
        break;
      case 'pass':
        say(`${who(p)} 没有买${label(e.i)}。`);
        await pause(420);
        break;
      case 'poor':
        signSpace(e.i, s, `${who(p)} 的钱不够，买不起这里。`);
        say(`${who(p)} 买不起${label(e.i)}。`);
        await pause(950);
        break;
      case 'up':
        render(s); pop(e.i);
        signSpace(e.i, s, e.free ? `市政府出钱，这里升级成了${LEVELS[e.lv]}。` : `${who(p)} 把这里升级成了${LEVELS[e.lv]}。`);
        say(e.free ? `${label(e.i)}免费升级成${LEVELS[e.lv]}。` : `${who(p)} ${e.pass ? '路过时' : ''}把${label(e.i)}升级成${LEVELS[e.lv]}。`);
        await pause(950);
        break;
      case 'noup':
        say(`${who(p)} 路过${label(e.i)}，没有升级。`);
        await pause(350);
        break;
      case 'home':
        say(`${who(p)} 回到自己的${label(e.i)}。`);
        await pause(480);
        break;
      case 'pay': {
        render(s);
        if (e.why === 'toll') {
          const line = `${who(p)} 付给 ${who(e.to)} ${SPACES[e.i].t === 'park' ? '门票' : '过路费'} ${money(e.amt)}。`;
          signSpace(e.i, s, line); say(line);
        } else if (e.why === 'gas') {
          const line = `${who(p)} 加油花了 ${money(e.amt)}。`;
          signSpace(e.i, s, line); say(line);
        } else if (e.why === 'gift') say(`${who(p)} 给了 ${who(e.to)} ${money(e.amt)}。`);
        else if (e.why === 'tax') say(`${who(p)} 交了 ${money(e.amt)} 税。`);
        else if (e.why !== 'bet') say(`${who(p)} 付了 ${money(e.amt)}。`);
        await pause(e.why === 'gift' ? 480 : 1000);
        break;
      }
      case 'gain':
        render(s);
        if (e.why === 'noup') say(`${who(p)} 没有能升级的城市，改领 ${money(e.amt)}。`);
        else if (e.why === 'pot') say(`${who(p)} 领走一半旅行基金 ${money(e.amt)}。`);
        else if (!e.why) say(`${who(p)} 得到 ${money(e.amt)}。`);
        await pause(650);
        break;
      case 'card': {
        const d = DECK[e.deck], c = d.cards[e.c];
        const facts = c.k === 'choice' ? c.o.map((o) => `<span><b>${o.b}</b>：${plain(o.x)}</span>`).join('') : `<span>${cardEffect(c)}</span>`;
        setSign({ kind: d.kind, g: d.g, tab: d.tab, title: c.n, text: c.x, facts, pic: s.pos[p] });
        say(`${who(p)} 抽到${d.tab}卡“${c.n}”：${plain(cardEffect(c))}。`);
        if (c.k === 'choice') await pause(500); // the choice itself is asked next
        else if (decider(p) !== 'me') await pause(1900);
        else await ack('继续');
        break;
      }
      case 'pick': {
        const d = DECK[e.deck], c = d.cards[e.c], o = c.o[e.o];
        setSign({ kind: d.kind, g: d.g, tab: d.tab, title: c.n, text: o.x, pic: s.pos[p] });
        say(`${who(p)} 选了“${o.b}”。`);
        await pause(900);
        break;
      }
      case 'gamble':
        await rollOne(e.d);
        say(`${who(p)} 掷出 ${e.d} 点，${e.ok ? `赢了 ${money(e.amt)}` : `输了 ${money(e.amt)}`}。`);
        await pause(500);
        break;
      case 'stuck':
        render(s);
        say(`${who(p)} 的护照过期了，下一回合走不了。`);
        await pause(900);
        break;
      case 'swap':
        await Promise.all([hop(p, e.to), hop(e.with, e.from)]);
        render(s); here(e.to);
        say(`${who(p)} 和 ${who(e.with)} 交换了位置。`);
        await pause(700);
        break;
      case 'storm':
        render(s); pop(e.i);
        signSpace(e.i, s, `龙卷风刮掉了这里的一层，现在是${LEVELS[e.lv]}。`);
        say(`龙卷风刮掉了${label(e.i)}的一层。`);
        await pause(1300);
        break;
      case 'calm':
        say('棋盘上还没有建筑，龙卷风什么也没刮走。');
        await pause(700);
        break;
      case 'shield':
        render(s);
        say(`${who(p)} 得到一张会员卡，下一次过路费全免。`);
        await pause(800);
        break;
      case 'shield-use': {
        render(s);
        const line = `${who(p)} 出示会员卡，免付 ${who(e.to)} 的 ${money(e.amt)}。`;
        signSpace(e.i, s, line); say(line);
        await pause(1100);
        break;
      }
      case 'none':
        say(`${who(p)} 什么也没得到。`);
        await pause(600);
        break;
      case 'fun':
        say(`${who(p)} 玩${GAMES[e.g]}。`);
        await pause(250);
        break;
      case 'wheel': await showWheel(e); break;
      case 'quiz': await showQuiz(e); break;
      case 'hilo': await showHilo(e); break;
      case 'stake':
        render(s);
        say(`${who(p)} 在维加斯下注 ${money(e.amt)}，玩猜大小。`);
        await pause(400);
        break;
      case 'nobet':
        say(`${who(p)} 没有下注。`);
        await pause(300);
        break;
      case 'cashout':
        render(s);
        say(e.amt > 0 ? `${who(p)} 猜大小收手，拿走 ${money(e.amt)}。` : `${who(p)} 没有猜就收手了。`);
        setGameResult(e.amt > 0 ? `收手，拿走 ${money(e.amt)}。` : '收手了。', e.amt > 0);
        await pause(1000);
        closeGame();
        break;
      case 'pot':
        render(s);
        signSpace(s.pos[p], s, `${who(p)} 领走了旅行基金 ${money(e.amt)}。`);
        say(`${who(p)} 在夏威夷领走旅行基金 ${money(e.amt)}。`);
        await pause(1100);
        break;
      case 'snow':
        render(s);
        signSpace(s.pos[p], s, `暴风雪封路，${who(p)} 下一回合走不了。`);
        say(`${who(p)} 在阿拉斯加遇上暴风雪，要停一回合。`);
        await pause(1100);
        break;
      case 'stay':
        say(`${who(p)} 留在航天中心，哪儿也没去。`);
        await pause(450);
        break;
      case 'rest':
        say(`${who(p)} 正好停在起点。`);
        await pause(450);
        break;
      case 'again':
        say(`${who(p)} 掷出对子，再掷一次。`);
        await pause(380);
        break;
      case 'sell':
        render(s);
        say(e.lv < 0 ? `${who(p)} 卖掉${label(e.i)}，换回 ${money(e.amt)}。` : `${who(p)} 拆掉${label(e.i)}的一级，换回 ${money(e.amt)}。`);
        await pause(260);
        break;
      case 'due':
        say(`${who(p)} 付不起 ${money(e.amt)}。`);
        await pause(520);
        break;
      case 'bust': {
        render(s);
        const taker = typeof e.to === 'number' ? who(e.to) : '';
        setSign({ kind: 'plain', g: 'var(--paint)', title: `${SEATS[p].name}破产了`, pic: s.pos[p], badge: badge(p), grey: true,
          text: taker ? `还不起欠 ${taker} 的钱，全部产业都归 ${taker}。` : '还不起这笔钱，名下的产业全部收回。' });
        say(`${who(p)} 破产出局${taker ? `，产业全归 ${taker}` : ''}。`);
        await pause(1700);
        // nobody left to wait for: let the computer players finish quickly
        if (!net.on && !st.players.some((q) => !q.ai && !q.out)) setFast(true);
        break;
      }
      case 'note':
        say(`${who(p)} ${{ noprop: '名下没有产业，不用付钱', nobonus: '名下没有产业，没有分红', notax: '没有现金，不用交税', nopot: '赶上旅行基金是空的，什么也没拿到' }[e.x] || '什么也没发生'}。`);
        await pause(520);
        break;
      case 'over':
        render(s);
        await pause(500);
        break;
    }
  }

  async function playEvents(evs) {
    const id = run;
    busy = true;
    // a fund-raising sheet that is no longer needed goes away (the sale may have been made on another device)
    if (!sheet.hidden && sheetBody.querySelector('[data-sell]') && !(st.wait && st.wait.k === 'raise')) closeSheet();
    for (const e of evs) {
      if (id !== run) return;
      await show(e);
    }
    if (id !== run) return;
    busy = false;
    save();
    if (net.on && net.queue.length) pump(); else step();
  }

  function wait(p) {
    btns.innerHTML = `<span class="wait">${SEATS[p].name}行动中<span class="dots"><i></i><i></i><i></i></span></span>`;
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
      // someone else's decision, on their own device
      wait(w.p);
      const game = w.k === 'wheel' || w.k === 'quiz' || w.k === 'hilo';
      if (game && !fast) gameView(w, false);
      if (w.k === 'pick') showChoice(w);
      if (amHost()) drain();
      return;
    }
    if (d === 'ai') {
      const id = run;
      wait(w.p);
      const game = w.k === 'wheel' || w.k === 'quiz' || w.k === 'hilo';
      if (game && !fast) gameView(w, false);
      if (w.k === 'pick') showChoice(w);
      setTimeout(() => { if (id === run) dispatch(ZB.ai(st)); }, fast ? 200 : w.k === 'roll' ? 350 : game ? 1300 : w.k === 'pick' ? 1100 : 650);
    } else ask(w);
  }

  function dispatch(a) {
    if (busy || !st || st.over || !st.wait) return;
    const p = st.wait.p;
    if (net.on && !amHost()) {
      // a guest's move goes to the host, who applies it and sends everyone what happened
      if (decider(p) !== 'me') return;
      endPick();
      wait(p);
      send({ t: 'act', a, seq: net.seq });
      return;
    }
    endPick();
    if (decider(p) !== 'me') wait(p); else buttons([]);
    const evs = ZB.act(st, a);
    if (net.on) broadcast(evs);
    playEvents(evs);
  }

  function ask(w) {
    const p = w.p, s = view;
    if (w.k === 'roll') {
      signTurn(p, !!w.again, s);
      buttons([{ t: w.again ? '再掷一次' : '掷骰子', main: true, cta: true, go: () => dispatch({ type: 'roll' }) }]);
    } else if (w.k === 'buy') {
      signSpace(w.i, s);
      buttons([
        { t: `买下 <b>${money(SPACES[w.i].p)}</b>`, main: true, go: () => dispatch({ type: 'buy', yes: true }) },
        { t: '不买', go: () => dispatch({ type: 'buy', yes: false }) },
      ]);
    } else if (w.k === 'up') {
      const sp = SPACES[w.i], lv = s.level[w.i], k = ZB.countRegion({ owner: s.owner }, p, sp.g);
      here(w.i);
      signSpace(w.i, s, `${w.pass ? '路过自己的地盘，可以顺手升级。' : ''}升级成${LEVELS[lv + 1]}，过路费从 ${money(ZB.cityToll(sp.p, lv, k))} 涨到 ${money(ZB.cityToll(sp.p, lv + 1, k))}。`);
      buttons([
        { t: `升级 <b>${money(w.cost)}</b>`, main: true, go: () => dispatch({ type: 'up', yes: true }) },
        { t: '先不升', go: () => dispatch({ type: 'up', yes: false }) },
      ]);
    } else if (w.k === 'fly') {
      pick = { opts: w.opts, sel: -1 };
      board.classList.add('picking');
      w.opts.forEach((i) => cells[i].classList.add('can'));
      signSpace(s.pos[p], s, '点棋盘上亮着的格子，选一站直飞过去。');
      pickButtons();
    } else if (w.k === 'pick') {
      const c = showChoice(w);
      buttons(c.o.map((o, k) => ({ t: o.b, main: k === 0, go: () => dispatch({ type: 'pick', o: k }) })));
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
  }

  // a choice card stays on the sign while it is decided, with both options spelled out
  function showChoice(w) {
    const d = DECK[w.deck], c = d.cards[w.c];
    setSign({ kind: d.kind, g: d.g, tab: d.tab, title: c.n, text: c.x, facts: c.o.map((o) => `<span><b>${o.b}</b>：${plain(o.x)}</span>`).join(''), pic: view.pos[w.p] });
    return c;
  }

  // ------------------------------------------------------------------ the three small games, played in a sheet
  const SUITS = ['♠', '♥', '♦', '♣'];
  const face = (v) => ({ 1: 'A', 11: 'J', 12: 'Q', 13: 'K' }[v] || String(v));
  const playing = (v, k, cls) => `<span class="pc${cls ? ' ' + cls : ''}${k % 4 === 1 || k % 4 === 2 ? ' red' : ''}"><b>${face(v)}</b><i>${SUITS[k % 4]}</i></span>`;
  const WCOL = ['#ffc928', '#d1493f', '#3a9a5b', '#2f6fb0', '#ff8f6b', '#8c69b8', '#22a6b8', '#6b7078'];
  function wheelSVG() {
    const n = WHEEL.length, r = 100, seg = (k) => {
      const a0 = ((k * 360) / n - 90) * Math.PI / 180, a1 = (((k + 1) * 360) / n - 90) * Math.PI / 180;
      return `M0 0L${(r * Math.cos(a0)).toFixed(1)} ${(r * Math.sin(a0)).toFixed(1)}A${r} ${r} 0 0 1 ${(r * Math.cos(a1)).toFixed(1)} ${(r * Math.sin(a1)).toFixed(1)}Z`;
    };
    const labels = WHEEL.map((w, k) => {
      const mid = ((k + 0.5) * 360) / n - 90, rad = mid * Math.PI / 180, flip = Math.cos(rad) < -0.01;
      return `<text x="${(60 * Math.cos(rad)).toFixed(1)}" y="${(60 * Math.sin(rad)).toFixed(1)}" transform="rotate(${flip ? mid + 180 : mid} ${(60 * Math.cos(rad)).toFixed(1)} ${(60 * Math.sin(rad)).toFixed(1)})" fill="${k === 0 || k === 4 ? '#14161a' : '#fff'}">${w.b}</text>`;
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
      const can = human ? `<div class="row3"><button type="button" class="btn main" data-g="hi">比它大</button><button type="button" class="btn main" data-g="lo">比它小</button>${w.step > 0 ? `<button type="button" class="btn" data-g="stop">收手 <b>${money(w.win)}</b></button>` : ''}</div>` : '';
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
    const w = WHEEL[e.seg];
    say(`${who(e.p)} 转动幸运转盘，停在“${w.b}”。`);
    if (!gameOpen() && !fast) gameView({ k: 'wheel', p: e.p }, false);
    if (gameOpen()) {
      sheetBody.querySelectorAll('[data-g]').forEach((b) => { b.disabled = true; });
      const g = sheetBody.querySelector('.wheel .spin'), deg = 360 / WHEEL.length;
      // whole turns, then stop with the chosen slice under the pointer, not quite in its middle
      const turn = 360 * (fast ? 3 : 5) + 360 - (e.seg + 0.5) * deg + (Math.random() - 0.5) * deg * 0.6; // each game draws a fresh wheel at 0
      const dur = reduced ? 0 : fast ? 1200 : 2800;
      g.style.transition = `transform ${dur}ms cubic-bezier(.15,.7,.2,1)`;
      g.style.transform = `rotate(${turn}deg)`;
      await raw(dur + 150);
      setGameResult(`停在“${w.b}”。`, w.k !== 'pay' && w.k !== 'none');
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
      const back = sheetBody.querySelector('.pc.back');
      back.outerHTML = playing(e.to, e.step, 'flip ' + (e.ok ? 'ok' : 'no'));
      setGameResult(e.ok ? (e.done ? `猜对了！${e.step} 次全中，奖金 ${money(e.win)}。` : `猜对了，奖金涨到 ${money(e.win)}。`) : `翻出 ${face(e.to)}，猜错了${e.stake ? `，押金 ${money(e.stake)} 进了旅行基金` : ''}。`, e.ok);
      await pause(e.done ? 900 : 1100);
      if (e.done && !e.ok) { await pause(500); closeGame(); }
    }
  }

  function pickButtons() {
    const sel = pick.sel;
    buttons([
      { t: sel < 0 ? '先选一站' : '飞过去', main: true, off: sel < 0, go: () => dispatch({ type: 'fly', to: sel }) },
      { t: '不飞了', go: () => dispatch({ type: 'fly', to: null }) },
    ]);
  }
  function endPick() {
    if (!pick) return;
    pick = null;
    board.classList.remove('picking');
    cells.forEach((c) => c.classList.remove('can', 'sel'));
  }

  // ------------------------------------------------------------------ sheets
  function openSheet(html, modal) {
    if (sheet.hidden) lastFocus = document.activeElement;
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
  }
  const softClose = () => { if (!sheet.dataset.modal) closeSheet(); };

  const pips = (n) => `<span class="pips">${[1, 2, 3].map((k) => `<i${k <= n ? ' class="on"' : ''}></i>`).join('')}</span>`;
  // one line of a property list: its picture, its name, and whatever goes on the right
  const row = (i, sub, right) => `<li class="${tint(i)}"><span class="pv">${art(i)}</span><span class="nm">${SPACES[i].n}<small>${sub}</small></span>${right}</li>`;

  function openSpace(i) {
    const sp = SPACES[i], s = view, b = { owner: s.owner, level: s.level };
    let kind = 'plain', g = 'var(--paint)', pills = `<span class="pill soft">${sp.st}</span>`, body = '';
    if (sp.t === 'city') {
      const o = s.owner[i], k = o < 0 ? 1 : ZB.countRegion(b, o, sp.g);
      kind = 'place'; g = `var(--${sp.g})`;
      pills = `<span class="pill" style="--g:${g}">${REGIONS[sp.g].n}</span>` + pills;
      body = `<p>${o < 0 ? `还没有主人，售价 <b class="n">${money(sp.p)}</b>。` : `${who(o)} 的产业。${SEATS[o].name}在${REGIONS[sp.g].n}有 ${k} 座城市。`}</p>`
        + `<table class="tolls"><caption>别人停在这里要付的过路费</caption>${LEVELS.map((nm, l) => `<tr class="${o >= 0 && l === s.level[i] ? 'now' : ''}"><th>${pips(l)}${nm}</th><td>${money(ZB.cityToll(sp.p, l, k))}</td></tr>`).join('')}</table>`
        + (i === ZB.VEGAS ? `<p>不管这里是谁的，停下时都可以下注 ${money(HILO.stake)} 玩猜大小。</p>` : '')
        + `<p class="fine">每升一级花 ${money(ZB.upCost(i))}。${REGIONS[sp.g].n}一共 ${ZB.regionSize(sp.g)} 座城市，每多拥有一座，过路费加 ${RULES.regionStep * 100}%。</p>`;
    } else if (sp.t === 'park') {
      const o = s.owner[i], k = o < 0 ? 0 : ZB.countParks(b, o);
      kind = 'place'; g = 'var(--park)';
      pills = `<span class="pill" style="--g:${g}">国家公园</span>` + pills;
      body = `<p>${o < 0 ? `还没有主人，售价 <b class="n">${money(sp.p)}</b>。` : `${who(o)} 的公园。${SEATS[o].name}一共有 ${k} 座公园。`}</p>`
        + `<table class="tolls"><caption>门票按主人拥有的公园数量算</caption>${RULES.park.map((v, n) => `<tr class="${n + 1 === k ? 'now' : ''}"><th>${n + 1} 座公园</th><td>${money(v)}</td></tr>`).join('')}</table>`
        + '<p class="fine">公园不能升级。</p>';
    } else if (DECK[sp.t]) {
      const d = DECK[sp.t];
      kind = d.kind; g = d.g;
      pills = `<span class="pill" style="--g:${g}${sp.t === 'chance' ? ';color:var(--ink)' : ''}">${d.tab}</span>` + pills;
      body = sp.t === 'chance'
        ? `<p>停在这里抽一张机会卡，一共 ${CHANCE.length} 张。多半是好事：奖金、免费升级、会员卡、嘉年华门票，有的要你二选一。</p>`
        : `<p>停在这里抽一张命运卡，一共 ${FATE.length} 张。可能交税、被龙卷风刮掉一层楼、和旅伴换位置，也可能得到一笔遗产。</p>`;
    } else if (sp.t === 'fun') {
      kind = 'fun'; g = 'var(--fun)';
      pills = '<span class="pill" style="--g:var(--fun)">小游戏</span>' + pills;
      body = `<p>停在这里免费玩一个小游戏：</p><ul class="list"><li><b>幸运转盘</b>：奖金、会员卡、前进三站，也可能倒扣 $80。</li><li><b>知识问答</b>：一道关于美国的选择题，答对得 ${money(QUIZ_PRIZE)}。</li><li><b>猜大小</b>：猜下一张牌比这张大还是小，最多 ${HILO.steps} 次，奖金越翻越多。</li></ul>`;
    } else if (sp.t === 'gas') {
      body = `<p>停在这里付 ${money(RULES.gas)} 油钱。</p>`;
    } else if (sp.t === 'pot') {
      body = `<p>旅行基金现在有 <b class="n">${money(s.pot)}</b>。油钱和见闻卡上的罚款都存在这里。</p>`;
    } else if (sp.t === 'fly') {
      body = '<p>可以飞到任何一处没被别人占的城市或公园，落地后照常买地或升级。也可以选择不飞。</p>';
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
    const s = view, b = { owner: s.owner, level: s.level };
    const rows = SPACES.map((sp, i) => {
      const own = ZB.ownable(i), o = own ? s.owner[i] : -1, park = sp.t === 'park';
      const kind = sp.t === 'city' ? REGIONS[sp.g].n : park ? '国家公园' : DECK[sp.t] ? DECK[sp.t].tab : sp.t === 'fun' ? '小游戏' : sp.s || sp.st;
      const sub = o >= 0 ? `${kind}，${SEATS[o].name}的${park ? '公园' : LEVELS[s.level[i]]}` : kind;
      const right = !own ? '' : o < 0 ? `<span class="val">${money(sp.p)}</span>` : `<span class="val"><b class="pn" style="--pc:var(--p${o})">${money(ZB.toll(b, i))}</b></span>`;
      const g = sp.g ? `var(--${sp.g})` : park ? 'var(--park)' : DECK[sp.t] ? DECK[sp.t].g : sp.t === 'fun' ? 'var(--fun)' : 'var(--paint)';
      return `<li class="tap" style="--g:${g}"><button type="button" class="rowbtn" data-space="${i}"><span class="pv">${art(i)}</span><span class="nm">${sp.road ? `${sp.n}（${sp.road}）` : sp.n}<small>${sub}</small></span>${right}</button></li>`;
    }).join('');
    openSheet(`<h3 class="plain">全部站点</h3><p class="fine">按出发后经过的顺序排列。右边的数字，没有主人时是售价，有主人时是过路费。点一行看大图和详情。</p><ol class="rows">${rows}</ol>`);
  }

  function openRules() {
    openSheet($('rules').innerHTML);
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
      if (pick.opts.indexOf(i) < 0) return;
      pick.sel = i;
      cells.forEach((x, k) => x.classList.toggle('sel', k === i));
      signSpace(i, view);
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
  const net = { on: false, want: false, ws: null, code: '', cid: '', name: '', host: '', members: [], seats: null, seq: 0, queue: [], inbox: [], retry: 0, timer: 0 };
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
    if (s.ai || !present(s.cid)) return amHost() ? 'ai' : 'away'; // the host plays for anyone who has dropped out
    return 'away';
  }
  function send(m) {
    try { if (net.ws && net.ws.readyState === 1) net.ws.send(JSON.stringify(m)); } catch (err) { /* reconnecting */ }
  }
  function broadcast(evs, start) {
    net.seq++;
    send({ t: 'ev', evs, st, seq: net.seq, seats: net.seats, start: !!start });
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
      net.members = (Array.isArray(m.list) ? m.list : []).slice(0, 12).map((x) => ({ cid: String(x.cid), name: cleanName(x.name) }));
      net.host = String(m.host || '');
      if (frame.dataset.mode === 'lobby') {
        if (!net.greeted && net.members.length) {
          net.greeted = true;
          roomNote(amHost() ? `房间 ${net.code} 建好了。点“复制邀请”把链接发给朋友，或者告诉他们房间号。` : `已进入房间 ${net.code}，等房主开始。`);
        }
        syncLobby(); lobbyButtons();
      }
      else if (st && !st.over && !busy && was !== net.host && amHost()) { say('你现在是房主，由你的设备接着运行这一局。'); step(); }
      else if (st && !st.over && !busy && amHost()) step(); // someone dropped out or came back
    } else if (m.t === 'cfg' && !amHost()) {
      const c = m.cfg || {};
      cfg = { n: [2, 3, 4].includes(c.n) ? c.n : cfg.n, humans: cfg.humans, rounds: [20, 30, 50, 0].includes(c.rounds) ? c.rounds : cfg.rounds };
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
      enter(m.st, '已连上这一局。');
      if (st.over) showOver(); else { signTurn(st.wait ? st.wait.p : st.cur, false, view); step(); }
    } else if (m.t === 'act') {
      if (!amHost()) return;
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
    if (m.start || frame.dataset.mode === 'lobby' || !st) {
      enter(m.st, '大家从肯尼迪机场出发。');
      sweep();
    } else st = m.st;
    playEvents(Array.isArray(m.evs) ? m.evs : []);
  }

  // the host applies a guest's move when it is that guest's turn
  function drain() {
    if (busy || !st || st.over || !st.wait) return;
    const w = st.wait, seat = net.seats && net.seats[w.p];
    while (net.inbox.length) {
      const it = net.inbox.shift();
      if (!seat || it.from !== seat.cid || !it.a || typeof it.a !== 'object') continue;
      const evs = ZB.act(st, it.a);
      broadcast(evs); // even an empty answer tells the guest to look again
      playEvents(evs);
      return;
    }
  }

  // ----- the room in the lobby
  function syncRoom() {
    const ppl = net.members.slice(0, 4);
    if (cfg.n < ppl.length) cfg.n = Math.min(4, Math.max(2, ppl.length));
    lobby.querySelectorAll('input').forEach((i) => { i.disabled = !amHost() || (i.name === 'n' && +i.value < ppl.length); });
    $('n' + cfg.n).checked = true;
    $('r' + cfg.rounds).checked = true;
    lobby.querySelector('#lab-h').parentElement.hidden = true;
    let line = lobby.querySelector('.room');
    if (!line) { line = document.createElement('div'); line.className = 'room'; lobby.prepend(line); }
    const others = ppl.length < cfg.n ? `，另有 ${cfg.n - ppl.length} 位电脑玩家` : '';
    line.innerHTML = `<b>房间 ${net.code}</b><span>${net.on ? `${ppl.length} 人在线${others}` : '正在连接…'}</span>`;
    const seats = Array.from({ length: cfg.n }, (_, p) => (ppl[p] ? { cid: ppl[p].cid, name: ppl[p].name } : { ai: true }));
    nameSeats(seats);
    buildCrew(seats.map((x) => ({ ai: !!x.ai })));
    chips.forEach((c, p) => { if (seats[p].cid === net.cid) c.querySelector('.who').insertAdjacentHTML('beforeend', '<i class="me">你</i>'); });
    render({
      cash: Array.from({ length: cfg.n }, (_, i) => RULES.startCash + i * RULES.seatBonus),
      pos: new Array(cfg.n).fill(0), skip: new Array(cfg.n).fill(0), out: new Array(cfg.n).fill(false),
      owner: new Array(N).fill(-1), level: new Array(N).fill(0), pot: RULES.potSeed, cur: -1, round: 0,
    });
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
    const ppl = net.members.slice(0, 4);
    if (ppl.length < 2) return;
    const n = Math.max(cfg.n, ppl.length);
    net.seats = Array.from({ length: n }, (_, p) => (ppl[p] ? { cid: ppl[p].cid, name: ppl[p].name } : { ai: true }));
    nameSeats(net.seats);
    net.queue = []; net.inbox = [];
    enter(ZB.newGame({ players: net.seats.map((x, p) => ({ name: names0[p], ai: !!x.ai })), rounds: cfg.rounds }), '大家从肯尼迪机场出发。');
    sweep();
    const evs = ZB.begin(st);
    broadcast(evs, true);
    playEvents(evs);
  }

  function joinRoom(code) {
    net.code = code;
    net.want = true; net.on = false; net.greeted = false; net.seq = 0; net.seats = null; net.queue = []; net.inbox = []; net.members = []; net.host = '';
    try { window.history.replaceState(null, '', '#room-' + code); } catch (err) { /* hash is a convenience */ }
    closeSheet();
    showLobby();
    roomNote(`正在进入房间 ${code}…`);
    connect();
  }
  function leaveRoom() {
    net.want = false; net.on = false;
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
      <div class="stack"><button type="button" class="btn main" data-act="create">新建房间</button></div>
      <label class="field"><span>房间号</span><input id="rc" maxlength="4" autocapitalize="characters" autocomplete="off" placeholder="例如 K7PX" value="${code || ''}"></label>
      <div class="stack"><button type="button" class="btn" data-act="join">加入房间</button></div>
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
  const lineup = () => Array.from({ length: cfg.n }, (_, i) => ({ name: SEATS[i].name, ai: i >= cfg.humans }));

  function lobbyButtons() {
    if (net.want) { roomButtons(); return; }
    const how = { t: '怎么玩', go: openRules };
    if (loadSave()) {
      buttons([
        { t: '继续上一局', main: true, cta: true, go: () => { const d = loadSave(); if (d) resume(d); else lobbyButtons(); } },
        { t: '新的一局', go: newGame }, how]);
    } else buttons([{ t: '出发', main: true, cta: true, go: newGame }].concat(ONLINE ? [{ t: '联机', go: openOnline }] : [], [how]));
  }

  function syncLobby() {
    if (net.want) { syncRoom(); return; }
    if (cfg.humans > cfg.n) cfg.humans = cfg.n;
    lobby.querySelectorAll('input[name="h"]').forEach((i) => { i.disabled = +i.value > cfg.n; });
    $('n' + cfg.n).checked = true;
    $('h' + cfg.humans).checked = true;
    $('r' + cfg.rounds).checked = true;
    const n = cfg.n;
    buildCrew(lineup());
    render({
      cash: Array.from({ length: n }, (_, i) => RULES.startCash + i * RULES.seatBonus),
      pos: new Array(n).fill(0), skip: new Array(n).fill(0), out: new Array(n).fill(false),
      owner: new Array(N).fill(-1), level: new Array(N).fill(0), pot: RULES.potSeed, cur: -1, round: 0,
    });
  }

  function showLobby() {
    run++;
    st = null;
    busy = false;
    endPick();
    here(-1);
    frame.dataset.mode = 'lobby';
    post.hidden = true;
    post.innerHTML = '';
    signKey = '';
    logEl.innerHTML = pitchHTML;
    lobby.hidden = false;
    syncLobby();
    lobbyButtons();
  }

  lobby.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'n') cfg.n = +t.value;
    else if (t.name === 'h') cfg.humans = +t.value;
    else if (t.name === 'r') cfg.rounds = +t.value;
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
    lobby.hidden = true;
    post.hidden = false;
    here(-1);
    buildCrew(st.players);
    render(ZB.snap(st));
    setRound(view);
    // the dice lie as they were last thrown
    [0, 1].forEach((k) => { const v = st.dice && st.dice[k]; setDie(k, v >= 1 && v <= 6 ? v : k ? 3 : 5); });
    buttons([]);
    say(note);
  }

  function newGame() {
    enter(ZB.newGame({ players: lineup(), rounds: cfg.rounds }), '大家从肯尼迪机场出发。');
    sweep();
    playEvents(ZB.begin(st));
  }

  function resume(d) {
    if (d.cfg) cfg = d.cfg;
    setFast(!!d.fast);
    clearTimeout(sweepTimer);
    board.classList.remove('sweep');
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
    // the winner's card shows the best thing they own, with everyone's final worth beside it
    const mine = ZB.owned(st, win).sort((a, b) => ZB.toll(st, b) - ZB.toll(st, a));
    const rows = o.rank.map((r, k) =>
      `<li style="--pc:var(--p${r.p});--w:${r.out ? 0 : Math.round((r.worth / best) * 100)}%"><span class="place">${k + 1}</span><span>${SEATS[r.p].name}</span><span class="amt">${r.out ? '破产' : money(r.worth)}</span></li>`).join('');
    setSign({
      kind: 'turn', g: 'var(--card)', b: `var(--p${win})`, tab: '旅行结束', title: `${SEATS[win].name}赢了`, pic: mine.length ? mine[0] : st.players[win].pos, badge: badge(win),
      html: `<ol class="rank" aria-label="${o.why === 'last' ? '其他人都破产了' : `走完 ${st.round} 回合，按现金加产业排名`}">${rows}</ol>`,
    });
    if (net.on) {
      buttons(amHost()
        ? [{ t: '再来一局', main: true, go: startOnline }, { t: '回到房间', go: () => { send({ t: 'reset' }); showLobby(); } }]
        : [{ t: '等房主开新局', main: true, off: true, go: () => {} }, { t: '离开房间', go: leaveRoom }]);
      return;
    }
    buttons([{ t: '再来一局', main: true, go: newGame }, { t: '回到开始', go: showLobby }]);
  }

  // ------------------------------------------------------------------ keeping a game between visits
  function save() {
    if (net.want) return; // an online game lives with the host and the server
    try {
      if (st && !st.over) localStorage.setItem(SAVE_KEY, JSON.stringify({ st, fast, cfg }));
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
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => (st && !st.over ? { st, fast, cfg } : { cfg }));
  const boot = (d) => {
    if (d && d.st && d.st.v === 2 && !d.st.over) resume(d);
    else { if (d && d.cfg) cfg = d.cfg; showLobby(); }
    // an invitation link opens the join sheet with its room filled in
    const m = ONLINE && /^#room-([A-Z0-9]{4})$/.exec(location.hash || '');
    if (m) openOnline(m[1]);
  };
  if (hot && hot.ready) hot.ready(boot); else boot((hot && hot.data) || {});
})();

