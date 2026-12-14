// 流程图数据：位置、文案、时间轴（一轮 8 秒）
// 坐标空间按 356 宽设计，正好放进手机 390 宽的内层画布

export const DURATION = 8000;

// 每一步：节点高亮 + 进入该节点的连线流动
export const PHASES = [
  { at: 0, nodes: ['read'], edges: [], label: '读表格' },
  { at: 800, nodes: ['empty'], edges: ['e1'], label: '找空值' },
  { at: 1500, nodes: ['dup'], edges: ['e2'], label: '找重复' },
  { at: 2200, nodes: ['q1'], edges: ['e3'], label: '有问题吗？' },
  { at: 2900, nodes: ['mark', 'allow'], edges: ['e4', 'e5'], label: '记下问题行' },
  { at: 3600, nodes: ['q2'], edges: ['e6'], label: '阻止还是提示？' },
  { at: 4300, nodes: ['block', 'tip'], edges: ['e7', 'e8'], label: '阻止 / 提示' },
  { at: 5800, nodes: ['block', 'tip', 'allow'], edges: ['e7', 'e8'], label: '三种结局' },
];

export function phaseAt(t) {
  let index = 0;
  for (let i = 0; i < PHASES.length; i += 1) {
    if (t >= PHASES[i].at) index = i;
  }
  return index;
}

export const NODES = [
  {
    id: 'read',
    type: 'step',
    position: { x: 22, y: 0 },
    data: { n: 1, w: 312, h: 58, title: '读表格', sub: '打开文件，一行一行读进来' },
  },
  {
    id: 'empty',
    type: 'step',
    position: { x: 22, y: 76 },
    data: { n: 2, w: 312, h: 58, title: '找空值', sub: '勾了「必填」才查' },
  },
  {
    id: 'dup',
    type: 'step',
    position: { x: 22, y: 152 },
    data: { n: 3, w: 312, h: 58, title: '找重复', sub: '勾了「唯一」才查' },
  },
  {
    id: 'q1',
    type: 'decision',
    position: { x: 8, y: 232 },
    data: { n: 4, w: 340, h: 76, cut: 34, title: '有问题吗？', sub: '空值或重复' },
  },
  {
    id: 'mark',
    type: 'step',
    position: { x: 0, y: 334 },
    data: { n: 5, w: 200, h: 66, title: '记下问题行', sub: '哪行、哪列、什么问题' },
  },
  {
    id: 'allow',
    type: 'allow',
    position: { x: 216, y: 328 },
    data: { w: 140, h: 84, title: '可以导入', sub: '没发现问题' },
  },
  {
    id: 'q2',
    type: 'decision',
    position: { x: 0, y: 426 },
    data: { n: 6, w: 200, h: 72, cut: 26, title: '阻止还是提示？', sub: '看规则怎么设' },
  },
  {
    id: 'block',
    type: 'result',
    position: { x: 0, y: 518 },
    data: {
      w: 172,
      h: 96,
      tone: 'red',
      kicker: '选「阻止」',
      title: '这次不许导入',
      sub: '改好问题行再导',
    },
  },
  {
    id: 'tip',
    type: 'result',
    position: { x: 184, y: 518 },
    data: {
      w: 172,
      h: 96,
      tone: 'green',
      kicker: '选「提示」',
      title: '仍然可以导入',
      sub: '问题行列出来照样导',
    },
  },
];

const edgeBase = {
  type: 'smoothstep',
  animated: true,
  pathOptions: { borderRadius: 12, offset: 14 },
};

export const EDGES = [
  { ...edgeBase, id: 'e1', source: 'read', target: 'empty', tone: 'blue' },
  { ...edgeBase, id: 'e2', source: 'empty', target: 'dup', tone: 'blue' },
  { ...edgeBase, id: 'e3', source: 'dup', target: 'q1', tone: 'blue' },
  {
    ...edgeBase,
    id: 'e4',
    source: 'q1',
    target: 'mark',
    tone: 'blue',
    label: '有问题',
    pathOptions: { borderRadius: 10, offset: 12 },
  },
  {
    ...edgeBase,
    id: 'e5',
    source: 'q1',
    target: 'allow',
    tone: 'green',
    label: '没问题',
    pathOptions: { borderRadius: 10, offset: 12 },
  },
  { ...edgeBase, id: 'e6', source: 'mark', target: 'q2', tone: 'blue' },
  {
    ...edgeBase,
    id: 'e7',
    source: 'q2',
    target: 'block',
    tone: 'red',
    pathOptions: { borderRadius: 10, offset: 12 },
  },
  {
    ...edgeBase,
    id: 'e8',
    source: 'q2',
    target: 'tip',
    tone: 'green',
    pathOptions: { borderRadius: 10, offset: 12 },
  },
];

export const TONE_COLOR = {
  blue: '#2F6BFF',
  red: '#E4494F',
  green: '#16A34A',
};
