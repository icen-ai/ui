// Hourly fixture readings in metres above the local chart datum.
export const stations = [
  { zh: '北湾', en: 'North Bay', heights: [1.1,.9,.7,.6,.8,1.3,1.9,2.5,3,3.2,3.1,2.8,2.3,1.8,1.3,.9,.8,1,1.4,1.9,2.4,2.9,3,2.8] },
  { zh: '东岬', en: 'East Cape', heights: [2.4,2.7,2.9,2.8,2.5,2.1,1.7,1.2,.9,.7,.8,1.1,1.5,2,2.5,2.9,3.1,3,2.7,2.2,1.7,1.3,1,1.1] },
];
export const tideTime = (hour: number) => String(hour).padStart(2,'0') + ':00';
export const tideX = (hour: number) => 20 + hour * 20;
export const tideY = (height: number) => 154 - height * 38;
export const tideLine = (heights: number[]) => heights.map((h, i) => (i === 0 ? 'M' : 'L') + tideX(i) + ' ' + tideY(h)).join(' ');
