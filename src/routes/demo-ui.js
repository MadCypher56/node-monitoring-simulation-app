const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Node Monitor</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --bg: #ecf0f1; --surface: #ffffff; --primary: #2ecc71; --primary-dark: #27ae60;
      --danger: #e74c3c; --warning: #f39c12; --info: #3498db; --purple: #9b59b6;
      --text: #2c3e50; --muted: #7f8c8d; --border: #dfe6e9; --console-bg: #1a1e2e;
      --radius: 6px; --shadow: 0 2px 8px rgba(0,0,0,0.08);
    }
    body { font-family: 'Segoe UI', system-ui, sans-serif; background: var(--bg); color: var(--text); min-height: 100vh; }
    header { background: var(--surface); border-bottom: 1px solid var(--border); padding: 0 32px; height: 60px; display: flex; align-items: center; gap: 12px; box-shadow: var(--shadow); }
    .logo-dot { width: 12px; height: 12px; background: var(--primary); border-radius: 50%; animation: pulse 2s infinite; }
    @keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.6;transform:scale(1.3)} }
    header h1 { font-size: 18px; font-weight: 600; letter-spacing: -0.3px; }
    header .subtitle { font-size: 13px; color: var(--muted); margin-left: auto; }
    .main { max-width: 1100px; margin: 0 auto; padding: 28px 24px; display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    .card { background: var(--surface); border-radius: var(--radius); box-shadow: var(--shadow); padding: 20px; }
    .card.full-width { grid-column: 1 / -1; }
    .card-header { display: flex; align-items: center; gap: 10px; margin-bottom: 16px; padding-bottom: 12px; border-bottom: 1px solid var(--border); }
    .card-icon { width: 32px; height: 32px; border-radius: var(--radius); display: flex; align-items: center; justify-content: center; font-size: 15px; flex-shrink: 0; }
    .icon-green{background:#d5f5e3} .icon-blue{background:#d6eaf8} .icon-red{background:#fadbd8}
    .icon-yellow{background:#fdebd0} .icon-purple{background:#e8daef} .icon-teal{background:#d1f2eb}
    .card-header h2 { font-size: 14px; font-weight: 600; }
    .btn-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    .btn { padding: 8px 14px; border: none; border-radius: var(--radius); font-size: 13px; font-weight: 500; cursor: pointer; transition: opacity .15s, transform .1s; color: #fff; white-space: nowrap; }
    .btn:hover{opacity:.88} .btn:active{transform:scale(.97)}
    .btn-green{background:var(--primary)} .btn-blue{background:var(--info)} .btn-red{background:var(--danger)}
    .btn-yellow{background:var(--warning)} .btn-purple{background:var(--purple)} .btn-dark{background:#2c3e50}
    .field-group { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .field-label { font-size: 12px; color: var(--muted); font-weight: 500; }
    input[type=text], input[type=number] { padding: 7px 10px; border: 1px solid var(--border); border-radius: var(--radius); font-size: 13px; width: 110px; color: var(--text); background: var(--bg); outline: none; transition: border-color .2s; }
    input:focus { border-color: var(--info); }
    .stats-bar { display: flex; gap: 12px; margin-bottom: 20px; }
    .stat-chip { flex: 1; background: var(--surface); border-radius: var(--radius); padding: 14px 16px; box-shadow: var(--shadow); display: flex; flex-direction: column; gap: 4px; }
    .stat-chip .label { font-size: 11px; color: var(--muted); text-transform: uppercase; letter-spacing: .5px; font-weight: 600; }
    .stat-chip .value { font-size: 24px; font-weight: 700; line-height: 1; }
    .stat-chip.green .value{color:var(--primary-dark)} .stat-chip.red .value{color:var(--danger)} .stat-chip.blue .value{color:var(--info)}
    #console { background: var(--console-bg); border-radius: var(--radius); padding: 14px 16px; height: 280px; overflow-y: auto; font-family: 'Cascadia Code','Fira Code','Courier New',monospace; font-size: 12px; line-height: 1.7; }
    #console::-webkit-scrollbar{width:6px} #console::-webkit-scrollbar-track{background:transparent} #console::-webkit-scrollbar-thumb{background:#3d4466;border-radius:3px}
    .log-line{display:flex;gap:8px} .log-time{color:#636e8a;flex-shrink:0}
    .log-success{color:#2ecc71} .log-error{color:#e74c3c} .log-info{color:#74b9ff} .log-data{color:#a29bfe;word-break:break-all} .log-warn{color:#fdcb6e}
    .console-toolbar { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; }
    .console-toolbar .spacer{flex:1}
    .badge { background: var(--bg); color: var(--muted); border-radius: 20px; padding: 2px 8px; font-size: 11px; font-weight: 600; border: 1px solid var(--border); }
    @media(max-width:700px){.main{grid-template-columns:1fr}.card.full-width{grid-column:1}.stats-bar{flex-wrap:wrap}}
  </style>
</head>
<body>
<header>
  <div class="logo-dot"></div>
  <h1>Node Monitor</h1>
  <span class="subtitle">Prometheus &amp; Grafana Demo</span>
</header>
<div class="main">

  <div class="card full-width" style="padding:16px 20px;">
    <div class="stats-bar">
      <div class="stat-chip green"><span class="label">Requests Sent</span><span class="value" id="stat-total">0</span></div>
      <div class="stat-chip green"><span class="label">Successes</span><span class="value" id="stat-ok">0</span></div>
      <div class="stat-chip red"><span class="label">Errors</span><span class="value" id="stat-err">0</span></div>
      <div class="stat-chip blue"><span class="label">Avg Latency</span><span class="value" id="stat-lat">— ms</span></div>
    </div>
  </div>

  <div class="card">
    <div class="card-header"><div class="card-icon icon-green">🩺</div><h2>Health &amp; Metrics</h2></div>
    <div class="btn-row">
      <button class="btn btn-green" onclick="hit('/api/health')">Health Check</button>
      <button class="btn btn-dark"  onclick="hit('/metrics')">Raw Metrics</button>
    </div>
  </div>

  <div class="card">
    <div class="card-header"><div class="card-icon icon-blue">⏱</div><h2>Latency Simulation</h2></div>
    <div class="btn-row">
      <div class="field-group"><span class="field-label">Delay (ms)</span><input type="number" id="slowDelay" value="2000"/></div>
      <button class="btn btn-blue"  onclick="hit('/api/slow?delay=' + val('slowDelay'))">Slow</button>
      <button class="btn btn-green" onclick="hit('/api/fast')">Fast</button>
    </div>
  </div>

  <div class="card">
    <div class="card-header"><div class="card-icon icon-red">⚠️</div><h2>Error Simulation</h2></div>
    <div class="btn-row">
      <div class="field-group"><span class="field-label">Fail Rate</span><input type="number" id="failureRate" value="0.3" step="0.1" min="0" max="1"/></div>
      <button class="btn btn-yellow" onclick="hit('/api/flaky?failureRate=' + val('failureRate'))">Flaky</button>
      <button class="btn btn-red"    onclick="hit('/api/bad-request')">400</button>
      <button class="btn btn-red"    onclick="hit('/api/unauthorized')">401</button>
    </div>
  </div>

  <div class="card">
    <div class="card-header"><div class="card-icon icon-yellow">🔥</div><h2>Load Test</h2></div>
    <div class="btn-row">
      <div class="field-group"><span class="field-label">Requests</span><input type="number" id="loadCount" value="10" min="1" max="100"/></div>
      <button class="btn btn-yellow" onclick="loadBurst()">Burst</button>
      <button class="btn btn-dark"   onclick="hit('/api/load-test')">Single</button>
    </div>
  </div>

  <div class="card">
    <div class="card-header"><div class="card-icon icon-purple">👤</div><h2>Users API</h2></div>
    <div class="btn-row">
      <button class="btn btn-purple" onclick="hit('/api/users')">GET Users</button>
      <button class="btn btn-blue"   onclick="createUser()">POST User</button>
    </div>
  </div>

  <div class="card">
    <div class="card-header"><div class="card-icon icon-teal">📦</div><h2>Products API</h2></div>
    <div class="btn-row">
      <div class="field-group"><span class="field-label">Product ID</span><input type="number" id="productId" value="101"/></div>
      <button class="btn btn-green" onclick="hit('/api/products/' + val('productId'))">Get Product</button>
    </div>
  </div>

  <div class="card full-width">
    <div class="console-toolbar">
      <div class="card-icon icon-blue" style="margin-right:2px;">🖥</div>
      <h2>Console Output</h2>
      <span class="spacer"></span>
      <span class="badge" id="log-count">0 logs</span>
      <button class="btn btn-dark" style="padding:5px 12px;" onclick="clearConsole()">Clear</button>
    </div>
    <div id="console"></div>
  </div>

</div>
<script>
  const stats={total:0,ok:0,err:0,latencies:[]};
  let logCount=0;
  function val(id){return document.getElementById(id).value;}
  function updateStats(){
    document.getElementById('stat-total').textContent=stats.total;
    document.getElementById('stat-ok').textContent=stats.ok;
    document.getElementById('stat-err').textContent=stats.err;
    const avg=stats.latencies.length?Math.round(stats.latencies.reduce((a,b)=>a+b,0)/stats.latencies.length):null;
    document.getElementById('stat-lat').textContent=avg!==null?avg+' ms':'— ms';
  }
  async function hit(url,method='GET',body=null){
    const start=performance.now(); stats.total++; updateStats();
    try{
      const res=await fetch(url,{method,headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):null});
      const ms=Math.round(performance.now()-start);
      stats.latencies.push(ms); if(stats.latencies.length>200)stats.latencies.shift();
      let preview=''; try{const t=await res.text();preview=t.slice(0,200);}catch(e){}
      if(res.ok){stats.ok++;addLog('success',method+' '+url,res.status+' · '+ms+'ms',preview);}
      else{stats.err++;addLog('error',method+' '+url,res.status+' · '+ms+'ms',preview);}
    }catch(err){stats.err++;addLog('warn',method+' '+url,'FAILED',err.message);}
    updateStats();
  }
  function addLog(type,label,meta,detail){
    logCount++;
    document.getElementById('log-count').textContent=logCount+' log'+(logCount===1?'':'s');
    const now=new Date().toLocaleTimeString('en-GB');
    const c=document.getElementById('console');
    const line=document.createElement('div'); line.className='log-line';
    line.innerHTML='<span class="log-time">'+now+'</span><span class="log-'+type+'">'+esc(label)+'</span><span class="log-info">'+esc(meta)+'</span>'+(detail?'<span class="log-data">'+esc(detail)+'</span>':'');
    c.appendChild(line); c.scrollTop=c.scrollHeight;
  }
  function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
  function clearConsole(){document.getElementById('console').innerHTML='';logCount=0;document.getElementById('log-count').textContent='0 logs';}
  function createUser(){hit('/api/users','POST',{name:'demo-'+Math.floor(Math.random()*9000+1000),email:'demo@example.com'});}
  async function loadBurst(){
    const n=parseInt(val('loadCount'))||10;
    addLog('info','BURST','Sending '+n+' requests…','');
    for(let i=0;i<n;i++){await hit('/api/load-test');await new Promise(r=>setTimeout(r,80));}
    addLog('info','BURST','Done — '+n+' requests sent','');
  }
  addLog('info','Node Monitor ready','Trigger endpoints below','');
</script>
</body>
</html>`);
});

module.exports = router;
