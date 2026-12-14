import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ReactFlow, Background, BackgroundVariant, MarkerType } from '@xyflow/react';

import { StepNode, DecisionNode, AllowNode, ResultNode } from './nodes.jsx';
import { NODES, EDGES, PHASES, DURATION, TONE_COLOR, phaseAt } from './flow.js';
import { IcoBack, IcoReplay, IcoPause, IcoPlay } from './icons.jsx';

const nodeTypes = {
  step: StepNode,
  decision: DecisionNode,
  allow: AllowNode,
  result: ResultNode,
};

const WIRE_IDLE = '#C4D4E9';

function readFixedTime() {
  const raw = new URLSearchParams(window.location.search).get('t');
  if (raw === null || raw === '') return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

export default function FlowScreen({ onClose, inline = false }) {
  const fixedTime = useMemo(readFixedTime, []);
  const [phase, setPhase] = useState(() => (fixedTime === null ? 0 : phaseAt(fixedTime % DURATION)));
  const [playing, setPlaying] = useState(true);
  const barRef = useRef(null);
  const clock = useRef({ offset: 0, start: 0, elapsed: 0, phase: 0 });

  const setBar = (t) => {
    if (barRef.current) barRef.current.style.width = `${(t / DURATION) * 100}%`;
  };

  useEffect(() => {
    if (fixedTime !== null) {
      setBar(fixedTime % DURATION);
      return undefined;
    }
    if (!playing) return undefined;

    let raf = 0;
    const c = clock.current;
    c.start = 0;

    const tick = (now) => {
      if (!c.start) c.start = now;
      const t = (c.offset + (now - c.start)) % DURATION;
      c.elapsed = t;
      setBar(t);
      const p = phaseAt(t);
      if (p !== c.phase) {
        c.phase = p;
        setPhase(p);
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, fixedTime]);

  const replay = useCallback(() => {
    const c = clock.current;
    c.offset = 0;
    c.elapsed = 0;
    c.phase = 0;
    c.start = 0;
    setBar(0);
    setPhase(0);
    setPlaying(true);
  }, []);

  const toggle = useCallback(() => {
    setPlaying((wasPlaying) => {
      if (wasPlaying) clock.current.offset = clock.current.elapsed;
      return !wasPlaying;
    });
  }, []);

  const nodes = useMemo(
    () =>
      NODES.map((node) => ({
        ...node,
        draggable: false,
        connectable: false,
        className: PHASES[phase].nodes.includes(node.id) ? 'is-active' : '',
      })),
    [phase],
  );

  const edges = useMemo(
    () =>
      EDGES.map((edge) => {
        const on = PHASES[phase].edges.includes(edge.id);
        return {
          ...edge,
          className: `edge edge--${edge.tone}${on ? ' is-active' : ''}`,
          markerEnd: {
            type: MarkerType.ArrowClosed,
            width: 13,
            height: 13,
            color: on ? TONE_COLOR[edge.tone] : WIRE_IDLE,
          },
          labelStyle: { fill: '#5A6779', fontSize: 10.5, fontWeight: 600 },
          labelBgStyle: { fill: '#FFFFFF', stroke: '#E4EBF6', strokeWidth: 1 },
          labelBgPadding: [5, 3],
          labelBgBorderRadius: 7,
        };
      }),
    [phase],
  );

  const legend = (
    <div className="fs-legend">
      <span>
        <i className="dot dot--blue" />
        主流程
      </span>
      <span>
        <i className="dot dot--red" />
        阻止
      </span>
      <span>
        <i className="dot dot--green" />
        提示 / 允许
      </span>
    </div>
  );

  return (
    <div
      className={inline ? 'fscreen fscreen--inline' : 'fscreen'}
      role={inline ? 'region' : 'dialog'}
      aria-modal={inline ? undefined : 'true'}
      aria-label="导入校验流程图"
    >
      {inline ? (
        <div className="fs-inline-hd">
          <div>
            <h3>校验流程图</h3>
            <p>跟着高亮看一遍，8 秒一轮</p>
          </div>
          {legend}
        </div>
      ) : (
        <header className="fs-top">
          <div className="fs-hd">
            <button className="fs-back" type="button" onClick={onClose}>
              <IcoBack />
              返回
            </button>
            <h2>导入校验流程图</h2>
            <button className="fs-x" type="button" onClick={onClose} aria-label="关闭流程图">
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M6.2 6.2l7.6 7.6M13.8 6.2l-7.6 7.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          {legend}
        </header>
      )}

      <div className="fs-canvas" data-phase={phase}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.06 }}
          minZoom={0.5}
          maxZoom={1.02}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          panOnDrag={false}
          panOnScroll={false}
          zoomOnScroll={false}
          zoomOnDoubleClick={false}
          zoomOnPinch={false}
          preventScrolling={false}
        >
          <Background variant={BackgroundVariant.Dots} gap={18} size={1.1} color="#DFE8F5" />
        </ReactFlow>
      </div>

      <footer className="fs-ft">
        <div className="fs-step">
          <span className="fs-step-no">{phase + 1}</span>
          <span className="fs-step-tx">
            正在看：<b>{PHASES[phase].label}</b>
          </span>
          <span className="fs-step-meta">一轮约 8 秒 · 自动循环</span>
        </div>

        <div className="progress">
          <span ref={barRef} />
        </div>

        <div className="fs-btns">
          <button className="fs-btn fs-btn--primary" type="button" onClick={replay}>
            <IcoReplay />
            重播一遍
          </button>
          <button className="fs-btn fs-btn--ghost" type="button" onClick={toggle} aria-pressed={!playing}>
            {playing ? <IcoPause /> : <IcoPlay />}
            {playing ? '暂停' : '继续'}
          </button>
        </div>
      </footer>
    </div>
  );
}
