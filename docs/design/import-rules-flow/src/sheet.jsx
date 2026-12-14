import { useState } from 'react';

const FIELDS = [
  '资产编号',
  '资产名称',
  '资产类别',
  '使用部门',
  '存放位置',
  '购置日期',
  '负责人',
  '备注说明',
];

const RULE_OPTIONS = [
  { id: 'req', name: '必填', desc: '这一格不能空着' },
  { id: 'uni', name: '唯一', desc: '同样的内容只能出现一次' },
  { id: 'both', name: '两个都勾', desc: '不能空，也不能重复' },
];

const MODE_OPTIONS = [
  { id: 'block', name: '阻止导入', desc: '有问题就不让导' },
  { id: 'tip', name: '仅提示', desc: '照样能导，问题行列出来' },
];

function Dot() {
  return (
    <span className="radio" aria-hidden="true">
      <svg viewBox="0 0 20 20">
        <path
          d="M5.6 10.4l2.9 2.9 5.9-6.2"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export default function RuleSheet({ onClose }) {
  const [field, setField] = useState('资产名称');
  const [rule, setRule] = useState('req');
  const [mode, setMode] = useState('block');

  const ruleName = RULE_OPTIONS.find((item) => item.id === rule).name;
  const modeName = MODE_OPTIONS.find((item) => item.id === mode).name;

  return (
    <div className="sheet-wrap" role="dialog" aria-modal="true" aria-label="添加规则">
      <div className="backdrop" />
      <div className="sheet">
        <span className="grabber" aria-hidden="true" />

        <div className="sheet-hd">
          <div>
            <div className="sheet-eyebrow">新建一条校验</div>
            <h3>添加规则</h3>
          </div>
          <button className="sheet-x" type="button" onClick={onClose} aria-label="关闭">
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path
                d="M6 6l8 8M14 6l-8 8"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="sheet-body">
          <section className="pick">
            <div className="pick-hd">
              <span className="step-no">1</span>
              <span className="pick-lb">选字段</span>
              <span className="pick-hint">共 8 个 · 上下滑动</span>
            </div>
            <div className="fields">
              {FIELDS.map((name) => {
                const on = name === field;
                return (
                  <button
                    key={name}
                    type="button"
                    className={`field${on ? ' is-on' : ''}`}
                    onClick={() => setField(name)}
                  >
                    <span>{name}</span>
                    {on ? <Dot /> : null}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="pick">
            <div className="pick-hd">
              <span className="step-no">2</span>
              <span className="pick-lb">选规则</span>
            </div>
            <div className="opts">
              {RULE_OPTIONS.map((item) => {
                const on = item.id === rule;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`opt${on ? ' is-on' : ''}`}
                    onClick={() => setRule(item.id)}
                  >
                    <span className="opt-tx">
                      <span className="opt-t">{item.name}</span>
                      <span className="opt-d">{item.desc}</span>
                    </span>
                    <Dot />
                  </button>
                );
              })}
            </div>
          </section>

          <section className="pick">
            <div className="pick-hd">
              <span className="step-no">3</span>
              <span className="pick-lb">选处理</span>
            </div>
            <div className="modes">
              {MODE_OPTIONS.map((item) => {
                const on = item.id === mode;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`mode-card mode-card--${item.id}${on ? ' is-on' : ''}`}
                    onClick={() => setMode(item.id)}
                  >
                    <span className="mode-t">{item.name}</span>
                    <span className="mode-d">{item.desc}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <div className="sheet-sum">
          <span className="sum-lb">将新增</span>
          <span className="sum-v">
            {field} · {ruleName} · {modeName}
          </span>
        </div>

        <div className="sheet-ft">
          <button className="sbtn sbtn--cancel" type="button" onClick={onClose}>
            取消
          </button>
          <button className="sbtn sbtn--ok" type="button" onClick={onClose}>
            确定
          </button>
        </div>
      </div>
    </div>
  );
}
