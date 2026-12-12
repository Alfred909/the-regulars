import * as T from 'three';

export function createEditor({ scene, solids, yardCrates, setCamera, play }) {
  const panel = document.createElement('div');
  panel.attachShadow({ mode: 'open' });
  document.body.append(panel);
  const root = panel.shadowRoot;
  root.innerHTML = `<style>
  :host{position:fixed;inset:0;z-index:1000;color:#fff2d4;font:15px system-ui;pointer-events:auto}
  canvas{position:absolute;inset:0;touch-action:none;cursor:crosshair}
  aside{position:absolute;top:12px;left:12px;bottom:12px;width:min(270px,35vw);overflow:auto;background:#171422f5;padding:16px;border-top:4px solid #ffb255;border-radius:8px}
  h2{margin:0 0 12px;font: bold 23px Georgia}section{border-top:1px solid #514957;padding:10px 0}
  button,select,textarea,input{background:#363144;color:inherit;border:1px solid #63586e;border-radius:5px;padding:7px;margin:2px;font:inherit;max-width:100%;box-sizing:border-box}
  button{cursor:pointer}button:hover,button.active{background:#96ebce;color:#121520}
  button:disabled{opacity:.45;cursor:default}input{width:68px}textarea,select,#model{width:97%}
  small,output{display:block;color:#dfd5c7;margin:6px 0;white-space:pre-wrap;overflow-wrap:anywhere}
  output{max-height:190px;overflow:auto;color:#96ebce}strong{color:#ffbd70}
  </style><canvas></canvas><aside>
  <h2>Gai Fong · Studio</h2>
  <button id="rooms">Room studio ↗</button><select id="place"><option>Godown rooftops</option><option>Container yard</option><option>Gai Fong Street</option><option>Yee Kee</option></select>
  <button id="view">3D preview</button><button id="play">▶ Test at mark</button>
  <small>Right-drag to pan · Wheel to zoom<br>Click to mark a spawn or drag a prop.</small>
  <section><button id="move">Move</button><button id="area">Area</button><button id="draw">Sketch</button><button id="clear">Clear ink</button>
  <small id="where"></small>
  <button id="crate">+ Crate</button><button id="barrel">+ Barrel</button><button id="remove">Delete</button>
  <div id="fields"></div></section>
  <section><strong>Bridge study</strong>
  <small>Drag an area across the span. The long side sets the direction.</small>
  <select id="style"><option>Steel deck</option><option>Timber planks</option><option>Safety stripes</option><option>Neon edges</option></select>
  Width <input id="width" type="number" value="3" step=".5"> Gap <input id="gap" type="number" value="2" step=".5"> m
  <button id="bridge">Preview bridge</button></section>
  <section><strong>Design discussion</strong>
  <small>Local Ollama · Sends selection, sketch coordinates and project notes to localhost. Run a model with browser access enabled.</small>
  <input id="model" placeholder="Installed model name">
  <output id="log"></output>
  <textarea rows="3" id="prompt" placeholder="What would make this crossing feel riskier?"></textarea>
  <button id="ask">Discuss</button><button id="note">Save note</button></section>
  <strong id="status"></strong><div><button id="apply">Apply preview</button><button id="cancel">Discard</button></div>
  <button id="undo">Undo</button><button id="redo">Redo</button>
  <small id="saved"></small><button id="exit">Return to title</button>
  </aside>`;
  const el = (id) => root.getElementById(id);
  el('rooms').onclick = () => window.open('rooms.html', '_blank', 'noopener');
  const canvas = root.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 600);
  const places = [
    [2, 8.3, -74, 55],
    [0, 0, -44, 58],
    [0, 0, 0, 86],
    [0, 0, -104, 66],
  ];
  const key = 'regulars.studio.v1';
  let state = {
    items: yardCrates.map(({ x, z }) => ({ kind: 'crate', x, z, y: 0 })),
    lines: [],
    notes: [],
    area: { x: 2, z: -74, w: 14, d: 3 },
    mark: { x: -7, y: 8.3, z: -74 },
  };
  try {
    state = JSON.parse(localStorage.getItem(key)) || state;
  } catch {}
  const history = [],
    future = [];
  let focusX,
    focusZ,
    span,
    tool,
    drag,
    selected = -1,
    preview = null,
    angled = false;
  const group = new T.Group();
  const bounds = [];
  const fog = scene.fog;
  function clearGeometry() {
    for (const b of bounds) solids.splice(solids.indexOf(b), 1);
    bounds.length = 0;
    group.traverse((m) => {
      m.geometry?.dispose();
      m.material?.dispose();
    });
    group.clear();
  }
  function geometry() {
    clearGeometry();
    const items = state.items.slice();
    if (preview) items[preview.index] = preview.item;
    items.forEach((p, i) => {
      function part(w, h, d, x, y, z, color, solid = false, round = false) {
        const shape = round
          ? new T.CylinderGeometry(w / 2, w / 2, h, 16)
          : new T.BoxGeometry(w, h, d);
        const mesh = new T.Mesh(shape, new T.MeshStandardMaterial({ color }));
        mesh.position.set(x, y, z);
        group.add(mesh);
        if (solid) {
          const b = {
            minX: x - w / 2,
            maxX: x + w / 2,
            minZ: z - d / 2,
            maxZ: z + d / 2,
            y0: y - h / 2,
            h: y + h / 2,
          };
          bounds.push(b);
          solids.push(b);
        }
      }
      const color = preview?.index === i ? 0x43dabb : null;
      if (p.kind === 'bridge') {
        const half = (p.length - p.gap) / 2;
        const deck = (u, v, l, w, y, h, c, solid) =>
          part(
            p.across ? l : w,
            h,
            p.across ? w : l,
            p.x + (p.across ? u : v),
            p.y + y,
            p.z + (p.across ? v : u),
            c,
            solid,
          );
        for (const sign of [-1, 1]) {
          const u = (sign * (half + p.gap)) / 2;
          deck(
            u,
            0,
            half,
            p.width,
            -0.14,
            0.28,
            color ?? [0x617486, 0x97643d, 0x393849, 0x35304a][p.style],
            true,
          );
          for (const side of [-1, 1])
            deck(
              u,
              side * (p.width / 2 - 0.06),
              half,
              0.12,
              0.01,
              0.02,
              [0xb8cad5, 0x513126, 0xffae12, 0x00ffdf][p.style],
            );
          if (p.style === 1 || p.style === 2)
            for (let k = 0.25; k < half; k += 0.5)
              deck(
                u - half / 2 + k,
                0,
                0.04,
                p.width,
                0.01,
                0.02,
                p.style === 1 ? 0x472f25 : 0xffae12,
              );
        }
      } else {
        const round = p.kind === 'barrel';
        const w = round ? 0.86 : 1.2;
        part(
          w,
          1.2,
          w,
          p.x,
          p.y + 0.6,
          p.z,
          color ?? (round ? 0xb34138 : 0xa47a45),
          true,
          round,
        );
        for (const offset of [0.2, 1])
          part(
            w + 0.04,
            0.08,
            w + 0.04,
            p.x,
            p.y + offset,
            p.z,
            0x493845,
            false,
            round,
          );
      }
    });
  }
  const snap = (n) => Math.round(n * 4) / 4;
  function render() {
    const width = (canvas.width = innerWidth),
      height = (canvas.height = innerHeight);
    const margin = root.querySelector('aside').getBoundingClientRect().right;
    const scale = Math.min((width - margin) / span, height / span);
    camera.left = -(width + margin) / 2 / scale;
    camera.right = (width - margin) / 2 / scale;
    camera.top = height / 2 / scale;
    camera.bottom = -camera.top;
    camera.up.set(0, 0, -1);
    camera.position.set(focusX, 150, focusZ + (angled ? 135 : 0));
    camera.lookAt(focusX, 0, focusZ);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    if (angled) return;
    const X = (x) => (width + margin) / 2 + (x - focusX) * scale;
    const Z = (z) => height / 2 + (z - focusZ) * scale;
    const a = state.area;
    ctx.strokeStyle = '#ffbd70';
    ctx.fillStyle = '#ffbd7020';
    ctx.fillRect(X(a.x - a.w / 2), Z(a.z - a.d / 2), a.w * scale, a.d * scale);
    ctx.strokeRect(
      X(a.x - a.w / 2),
      Z(a.z - a.d / 2),
      a.w * scale,
      a.d * scale,
    );
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#7bffde';
    for (const line of state.lines) {
      ctx.beginPath();
      for (const point of line) ctx.lineTo(X(point.x), Z(point.z));
      ctx.stroke();
    }
    const p = state.items[selected];
    if (p) ctx.strokeRect(X(p.x) - 12, Z(p.z) - 12, 24, 24);
    ctx.fillStyle = '#fff';
    ctx.fillText('✚ START', X(state.mark.x) - 4, Z(state.mark.z));
  }
  function refresh() {
    geometry();
    render();
    const p = state.items[selected] ?? state.mark;
    el('where').textContent =
      (p.kind ?? 'Start') +
      ' · Area ' +
      state.area.w +
      ' × ' +
      state.area.d +
      ' m';
    el('fields').replaceChildren();
    for (const field of ['x', 'y', 'z']) {
      const input = document.createElement('input');
      input.type = 'number';
      input.step = 0.1;
      input.value = p[field];
      input.onchange = () => {
        if (Number.isFinite(input.valueAsNumber))
          change(() => (p[field] = input.valueAsNumber));
      };
      el('fields').append(field, input);
    }
    el('log').textContent = state.notes.join('\n');
    el('log').scrollTop = el('log').scrollHeight;
    el('play').disabled = !!preview;
    el('apply').disabled = el('cancel').disabled = !preview;
    el('remove').disabled = selected < 0;
    el('undo').disabled = !history.length;
    el('redo').disabled = !future.length;
    el('status').textContent = preview
      ? 'Preview only · ' + preview.item.kind
      : '';
    try {
      localStorage.setItem(key, JSON.stringify(state));
      el('saved').textContent = 'Saved in this browser';
    } catch {
      el('saved').textContent = 'Storage unavailable · session only';
    }
  }
  function change(fn) {
    history.push(structuredClone(state));
    if (history.length > 60) history.shift();
    future.length = 0;
    preview = null;
    fn();
    refresh();
  }
  function restore(from, to) {
    to.push(state);
    state = from.pop();
    selected = -1;
    preview = null;
    refresh();
  }
  el('undo').onclick = () => restore(history, future);
  el('redo').onclick = () => restore(future, history);
  function choose(name) {
    tool = name;
    for (const id of ['move', 'area', 'draw'])
      el(id).classList.toggle('active', id === name);
  }
  for (const id of ['move', 'area', 'draw']) el(id).onclick = () => choose(id);
  choose('move');
  el('clear').onclick = () => change(() => (state.lines = []));
  el('place').onchange = () => {
    let y;
    [focusX, y, focusZ, span] = places[el('place').selectedIndex];
    selected = -1;
    change(() => (state.mark = { x: focusX, y, z: focusZ }));
  };
  el('view').onclick = () => {
    angled = !angled;
    el('view').textContent = angled ? 'Back to plan' : '3D preview';
    render();
  };
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onwheel = (e) => {
    e.preventDefault();
    span = Math.max(6, Math.min(180, span * Math.exp(e.deltaY * 0.001)));
    render();
  };
  function position(e) {
    const scale = (camera.right - camera.left) / innerWidth;
    return {
      x: snap(focusX + camera.left + e.clientX * scale),
      z: snap(focusZ + (e.clientY - innerHeight / 2) * scale),
    };
  }
  canvas.onpointerdown = (e) => {
    if (angled || drag) return;
    canvas.setPointerCapture(e.pointerId);
    const start = position(e);
    drag = { start, original: structuredClone(state), pan: e.button !== 0 };
    if (drag.pan) return;
    preview = null;
    if (tool === 'draw') state.lines.push([start]);
    if (tool === 'move') {
      selected = state.items.findLastIndex(
        (p) => Math.hypot(p.x - start.x, p.z - start.z) < 1,
      );
      if (selected < 0) Object.assign(state.mark, start);
    }
    refresh();
  };
  canvas.onpointermove = (e) => {
    if (!drag) return;
    const point = position(e),
      a = drag.start;
    if (drag.pan) {
      focusX += a.x - point.x;
      focusZ += a.z - point.z;
    } else if (tool === 'draw') state.lines.at(-1).push(point);
    else if (tool === 'area')
      state.area = {
        x: (a.x + point.x) / 2,
        z: (a.z + point.z) / 2,
        w: Math.abs(point.x - a.x),
        d: Math.abs(point.z - a.z),
      };
    else if (selected >= 0) {
      const p = drag.original.items[selected];
      Object.assign(state.items[selected], {
        x: p.x + point.x - a.x,
        z: p.z + point.z - a.z,
      });
      geometry();
    }
    render();
  };
  canvas.onlostpointercapture = () => {
    if (!drag) return;
    if (!drag.pan) {
      history.push(drag.original);
      if (history.length > 60) history.shift();
      future.length = 0;
    }
    drag = null;
    refresh();
  };
  for (const kind of ['crate', 'barrel'])
    el(kind).onclick = () =>
      change(() => {
        selected = state.items.push({ ...state.mark, kind }) - 1;
        choose('move');
      });
  el('remove').onclick = () =>
    change(() => {
      state.items.splice(selected, 1);
      selected = -1;
    });
  function bridge() {
    const { x, z, w, d } = state.area;
    const length = Math.max(w, d),
      width = el('width').valueAsNumber,
      gap = el('gap').valueAsNumber;
    if (!(width >= 0.5 && width <= 20 && gap >= 0 && length - gap >= 1)) {
      el('status').textContent =
        'Choose width 0.5–20 m and leave at least 1 m of deck.';
      return;
    }
    preview = {
      index: state.items.length,
      item: {
        kind: 'bridge',
        x,
        z,
        y: state.mark.y,
        length,
        width,
        gap,
        across: w >= d,
        style: el('style').selectedIndex,
      },
    };
    refresh();
  }
  el('bridge').onclick = bridge;
  el('style').onchange = bridge;
  el('apply').onclick = () => {
    const { index, item } = preview;
    change(() => {
      state.items[index] = item;
      selected = index;
      choose('move');
    });
  };
  el('cancel').onclick = () => {
    preview = null;
    refresh();
  };
  el('note').onclick = () => {
    if (el('prompt').value.trim())
      change(() => state.notes.push(el('prompt').value));
    el('prompt').value = '';
  };
  el('ask').onclick = async () => {
    const prompt = el('prompt').value.trim();
    if (!prompt) return;
    const snapshot = JSON.stringify({ ...state, selected });
    el('ask').disabled = true;
    el('status').textContent = 'Waiting for Ollama…';
    try {
      const response = await fetch('http://127.0.0.1:11434/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: el('model').value.trim(),
          stream: false,
          format: 'json',
          prompt: `Discuss the level design. Return JSON {reply:string,action:"none"|"bridge"|"move"|"crate"|"barrel",width:number,gap:number}. Only propose edits when requested. Move means selected prop to mark. Bridge spans area at mark height. Coordinates in meters, lines are sketches. State ${snapshot} Request ${prompt}`,
        }),
        signal: AbortSignal.timeout(90000),
      });
      if (!response.ok) throw Error('Check the installed model name');
      const result = JSON.parse((await response.json()).response);
      if (typeof result.reply !== 'string') throw Error('Invalid response');
      if (panel.hidden) return;
      if (snapshot !== JSON.stringify({ ...state, selected }))
        throw Error('Selection changed. Ask again');
      change(() =>
        state.notes.push('You · ' + prompt, 'Studio · ' + result.reply),
      );
      el('prompt').value = '';
      if (result.action === 'bridge') {
        if (Number.isFinite(result.width)) el('width').value = result.width;
        if (Number.isFinite(result.gap)) el('gap').value = result.gap;
        bridge();
      } else if (['crate', 'barrel'].includes(result.action)) {
        preview = {
          index: state.items.length,
          item: { kind: result.action, ...state.mark },
        };
      } else if (result.action === 'move' && selected >= 0) {
        preview = {
          index: selected,
          item: { ...state.items[selected], ...state.mark },
        };
      }
      if (preview) refresh();
    } catch (error) {
      el('status').textContent = 'Ollama · ' + error.message;
    } finally {
      el('ask').disabled = false;
    }
  };
  const back = document.createElement('button');
  back.className = 'go';
  back.textContent = 'Return to editor';
  document.querySelector('#btnResume').after(back);
  back.onclick = () => {
    sessionStorage.setItem(key, 'return');
    location.reload();
  };
  function close() {
    panel.hidden = true;
    scene.fog = fog;
    setCamera(null);
  }
  const endBack = back.cloneNode(true);
  endBack.onclick = back.onclick;
  document.querySelector('#btnRestart').after(endBack);
  el('play').onclick = () => {
    preview = null;
    geometry();
    close();
    play(state.mark);
  };
  el('exit').onclick = () => location.reload();
  const place = places.findIndex(([, , z]) => Math.abs(state.mark.z - z) < 12);
  el('place').selectedIndex = Math.max(0, place);
  focusX = state.mark.x;
  focusZ = state.mark.z;
  span = places[el('place').selectedIndex][3];
  return {
    open() {
      document.querySelector('#ovTitle').hidden = true;
      for (const crate of yardCrates) {
        crate.mesh.visible = false;
        solids.splice(solids.indexOf(crate.solid), 1);
      }
      scene.add(group);
      scene.fog = null;
      setCamera(camera);
      addEventListener('resize', render);
      refresh();
    },
  };
}
