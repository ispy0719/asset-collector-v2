import { useEffect, useState } from 'react';

import RuleSheet from './sheet.jsx';
import FlowScreen from './FlowScreen.jsx';
import { IcoChevron, IcoField, IcoRule, IcoMode, IcoTrash, IcoPlus, IcoSave, IcoInfo } from './icons.jsx';

const RULES = [
  {
    id: 'r1',
    field: '资产编号',
    tags: [
      ['必填', 'req'],
      ['唯一', 'uni'],
    ],
    mode: 'block',
  },
  {
    id: 'r2',
    field: '资产名称',
    tags: [['必填', 'req']],
    mode: 'block',
  },
  {
    id: 'r3',
    field: '使用部门',
    tags: [['唯一', 'uni']],
    mode: 'tip',
  },
];

const MANY_RULES = [
  { id: 'm1', field: '资产类别', tags: [['必填', 'req']], mode: 'block' },
  { id: 'm2', field: '规格型号', tags: [['必填', 'req']], mode: 'tip' },
  { id: 'm3', field: '存放地点', tags: [['必填', 'req']], mode: 'block' },
  { id: 'm4', field: '使用状况', tags: [['唯一', 'uni']], mode: 'tip' },
  { id: 'm5', field: '管理部门', tags: [['必填', 'req']], mode: 'block' },
];

function readParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

export default function App() {
  const [sheet, setSheet] = useState(() => readParam('sheet') === '1');
  const [open, setOpen] = useState(() => readParam('open') === '1');
  const [dockFixed, setDockFixed] = useState(false);
  const rules = readParam('many') === '1' ? RULES.concat(MANY_RULES) : RULES;
  const forceStatic = readParam('static') === '1';

  useEffect(() => {
    if (forceStatic) {
      setDockFixed(false);
      document.body.classList.remove('dock-fixed');
      return undefined;
    }
    const measure = () => {
      const fixed = document.documentElement.scrollHeight > window.innerHeight + 1;
      setDockFixed(fixed);
      document.body.classList.toggle('dock-fixed', fixed);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [rules.length, open, forceStatic]);

  return (
    <div className="page">
      <header className="hero">
        <div className="hero-top">
          <span className="eyebrow">资产盘点 · 导入设置</span>
        </div>
        <h1>导入校验规则</h1>
        <p className="hero-sub">先给表格定好规矩，导入时照着查。</p>
      </header>

      <section className="panel">
        <div className="panel-hd">
          <h2>配置说明</h2>
          <button
            className={`linkbtn${open ? ' is-open' : ''}`}
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
          >
            {open ? '收起详细说明' : '展开详细说明'}
            <IcoChevron />
          </button>
        </div>

        <ul className="gloss">
          <li>
            <i className="tag tag--req">必填</i>
            <span>这一格不能空着</span>
          </li>
          <li>
            <i className="tag tag--uni">唯一</i>
            <span>同样的内容只能出现一次</span>
          </li>
          <li>
            <span className="tag-pair">
              <i className="tag tag--req">必填</i>
              <i className="tag tag--uni">唯一</i>
            </span>
            <span>两个都勾 = 既不能空也不能重复，适合当主键</span>
          </li>
        </ul>

        {open ? (
          <div className="gloss-more">
            <p>· 必填扫到空单元格就算问题，会记下是第几行第几列。</p>
            <p>· 唯一会保留第一次出现的值，后面的重复行都会被标出来。</p>
            <p>· 「阻止」整批不导入；「仅提示」照样导入，问题行列成清单。</p>
            <FlowScreen inline />
            <button className="collapse-btn" type="button" onClick={() => setOpen(false)}>
              收起详细说明
            </button>
          </div>
        ) : null}
      </section>

      <section className="panel">
        <div className="panel-hd">
          <h2>校验规则</h2>
          <span className="panel-note">共 3 条 · 阻止 2 · 提示 1</span>
        </div>

        <ul className="rl">
          {rules.map((rule) => (
            <li className="rl-item" key={rule.id}>
              <div className="rl-top">
                <span className="rl-name">{rule.field}</span>
                <span className="rl-tags">
                  {rule.tags.map(([label, kind]) => (
                    <i className={`tag tag--${kind}`} key={label}>
                      {label}
                    </i>
                  ))}
                </span>
                <span className={`mode mode--${rule.mode}`}>
                  {rule.mode === 'block' ? '阻止导入' : '仅提示'}
                </span>
              </div>

              <div className="rl-acts">
                <button className="mini" type="button" onClick={() => setSheet(true)}>
                  <IcoField />
                  字段
                </button>
                <button className="mini" type="button" onClick={() => setSheet(true)}>
                  <IcoRule />
                  规则
                </button>
                <button className="mini" type="button" onClick={() => setSheet(true)}>
                  <IcoMode />
                  处理
                </button>
                <button className="mini mini--del" type="button">
                  <IcoTrash />
                  删除
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <p className="foot-note">
        <IcoInfo />
        导入前会按这里的规则查一遍，改完记得保存。
      </p>

      <div className={`dock${dockFixed ? ' dock--fixed' : ''}`}>
        <button className="dock-btn dock-btn--ghost" type="button" onClick={() => setSheet(true)}>
          <IcoPlus />
          添加规则
        </button>
        <button className="dock-btn dock-btn--primary" type="button">
          <IcoSave />
          保存规则
        </button>
      </div>

      {sheet ? <RuleSheet onClose={() => setSheet(false)} /> : null}
    </div>
  );
}
