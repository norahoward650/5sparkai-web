const $ = s => document.querySelector(s)
const all = s => [...document.querySelectorAll(s)]
const money = v => '$' + Math.round(v).toLocaleString('en-US')
function menu(open){
  $('#menu').classList.toggle('open',open)
  $('#hamburger').setAttribute('aria-expanded',open)
}
$('#hamburger').onclick = () => menu(!$('#menu').classList.contains('open'))
$('#menu').onclick = () => menu(false)
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
all('[data-demo]').forEach(b=>b.onclick=()=>$('#demo').showModal())
all('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close())
$('form').onsubmit = e=>{
  e.preventDefault()
  const data = new FormData(e.target)
  const body = `I'd like to schedule a 5spark demo.\n\n${data.get('person')}\n${data.get('email')}\n${data.get('note')}`
  $('form p').textContent='Send the draft in your email app to finish. If it didn’t open, email us directly below.'
  location.href='mailto:hello@5sparkai.com?subject=5spark%20demo%20request&body='+encodeURIComponent(body)
}

if ($('#chart')) {
  const channels = all('.channel')
  const period = $('select')
  let selected=0, bars=false, series, previous, days, buyers, cost, value
  const trend=[22,29,25,32,31,43,38,47,45,34,41,52,49,60,55,48,53,64,69,60,65,58,72,83,74,68,76,80,74,94]
  const date=i=>new Date(2026,11,32-days+i).toLocaleDateString('en-US',{month:'short',day:'numeric'})
  const total=a=>a.reduce((x,y)=>x+y,0)
  const pressed=(list,index)=>list.forEach((b,i)=>b.setAttribute('aria-pressed',i===index))
  function update(){
    days=Number(period.value.split(' ')[1])
    const groups=[48620,35280,21840,14360,8320].map((rev,k)=>{
      const data=Array.from({length:days},(_,i)=>{
        const j=Math.round(29*i/(days-1))
        return Math.round(rev/1570*(trend[j]+9*Math.sin(i*2.7+k*1.25)+4*Math.cos(k+i*5.7)))
      })
      const before=data.map((v,i)=>Math.round(v*(.82+.19*Math.cos(i*1.6+k/2))))
      const spend=Math.round(total(data)/[5.3,4.2,3.8,2.9,8.5][k])
      const count=Math.round(spend/[39,43,34,76,27][k])
      return {data,before,spend,count,ltv:[315,284,198,524,228][k]}
    })
    const sum=key=>total(groups.map(g=>g[key]))
    const combined=key=>groups[0][key].map((_,i)=>total(groups.map(g=>g[key][i])))
    groups.unshift({data:combined('data'),before:combined('before'),spend:sum('spend'),count:sum('count'),ltv:Math.round(total(groups.map(g=>g.ltv*g.count))/sum('count'))})
    pressed(channels,selected)
    channels.forEach((b,i)=>{
      const a=groups[i].data
      b.querySelector('b').textContent=money(total(a))
      const points=a.map((v,j)=>[60*j/(days-1),23-v/Math.max(...a)*21]).join(' ')
      b.querySelector('span').innerHTML='<svg viewBox="0 0 60 26"><polyline points="'+points+'" stroke="currentColor" fill="none" stroke-width="1.6" stroke-linejoin="round"/></svg>'
    })
    const g=groups[selected]
    series=g.data
    previous=g.before
    buyers=g.count
    cost=g.spend/buyers
    value=g.ltv
    const revenue=total(series)
    const metrics=[['Revenue',money(revenue),100*(revenue/total(previous)-1)],['ROAS',(revenue/g.spend).toFixed(2)+'x',14.2-selected],['CAC',money(cost),-8.3+selected],['LTV',money(value),12.8+selected]]
    $('.metrics').innerHTML=metrics.map(([n,v,d])=>`<div class="metric">${n}<strong>${v}</strong><small>${d>0?'↑':'↓'} ${Math.abs(d).toFixed(1)}%</small></div>`).join('')
    draw()
  }
  function draw(){
    const box=$('#chart'), w=box.clientWidth, small=w<500, h=small?170:210
    const left=small?39:48, right=w-12, top=17, bottom=h-29
    const step=(right-left)/(days-1+(bars?1:0))
    const x=i=>left+step*(i+(bars?.5:0))
    const unit=Math.max(...series)>4000?500:100
    const max=Math.ceil(Math.max(...series,...previous)/4/unit)*4*unit
    const y=v=>bottom-(bottom-top)*v/max
    const path=a=>a.map((v,i)=>(i?'L':'M')+x(i)+' '+y(v)).join(' ')
    let html='<defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="#2469ff" stop-opacity=".65"/><stop offset="1" stop-color="#225bff" stop-opacity=".03"/></linearGradient></defs>'
    for(let i=0;i<=4;i++){
      const v=max*i/4
      html+=`<text x="0" y="${y(v)+4}">$${v>=1000?v/1000+'k':v}</text><path d="M${left} ${y(v)}H${right}" stroke="#3b3e46" stroke-dasharray="4 4"/>`
    }
    const ticks=small?3:5
    for(let j=0;j<=ticks;j++){
      const i=Math.round((days-1)*j/ticks)
      html+=`<text text-anchor="${j===ticks?'end':j?'middle':'start'}" x="${x(i)}" y="${h-5}">${date(i)}</text>`
    }
    html+=bars?series.map((v,i)=>`<rect x="${x(i)-step*.34}" y="${y(v)}" width="${step*.68}" height="${bottom-y(v)}" fill="#3972ff" rx="2"/>`).join(''):`<path d="${path(series)}V${bottom}H${left}Z" fill="url(#area)"/><path d="${path(series)}" stroke="#477fff" stroke-width="3" stroke-linejoin="round" fill="none"/>`
    html+=`<path d="${path(previous)}" stroke="#a2aabf" stroke-width="1.7" fill="none" stroke-dasharray="5 5"/><g id="point"/></svg>`
    box.innerHTML=`<svg role="img" aria-label="Daily revenue for ${channels[selected].firstChild.nextSibling.textContent}, ${date(0)} to ${date(days-1)}" viewBox="0 0 ${w} ${h}" font-size="${small?10:12}" fill="#b9beca">`+html
    const pin=i=>{
      const a=x(i),b=y(series[i]), tx=a>w*.58?a-92:a+10
      $('#point').innerHTML=`<path d="M${a} ${b}V${bottom}" stroke="#8eb5ff" stroke-dasharray="3 4"/><circle cx="${a}" cy="${b}" r="9" fill="#4485ff66"/><circle cx="${a}" cy="${b}" r="5" stroke="white" stroke-width="2" fill="#2464ff"/><g transform="translate(${tx} ${Math.max(0,b-50)})"><rect width="82" height="44" rx="6" fill="#fff"/><text x="10" y="16" fill="#4a5364">${date(i)}</text><text x="10" y="34" fill="#141619" font-size="15" font-weight="bold">${money(series[i])}</text></g>`
    }
    box.onpointermove=e=>pin(Math.min(days-1,Math.max(0,Math.round((e.clientX-box.getBoundingClientRect().left-x(0))/step))))
    box.onpointerleave=()=>pin(Math.round(.69*(days-1)))
    box.onpointerleave()
  }
  channels.forEach((b,i)=>b.onclick=()=>{selected=i;update()})
  period.onchange=update
  const types=all('.legend button')
  types.forEach((b,i)=>b.onclick=()=>{bars=Boolean(i);pressed(types,i);draw()})
  update()
  window.addEventListener('resize',draw)
  $('#cohorts').onclick=()=>{
    $('#report p').textContent=channels[selected].firstChild.nextSibling.textContent+' · '+period.value
    $('tbody').innerHTML=[0,1,2].map(i=>{
      const from=Math.round(days*i/3), to=Math.round(days*(i+1)/3)
      const n=Math.round(buyers*to/days)-Math.round(buyers*from/days)
      return `<tr><td>${date(from)} – ${date(to-1)}</td><td>${n}</td><td>${money(cost+(i-1)*3)}</td><td>${money(value+(1-i)*12)}</td></tr>`
    }).join('')
    $('#report').showModal()
  }
  const inputs=all('input[type=range]')
  function calculate(){
    const [budget,roas,margin]=inputs.map(i=>+i.value)
    all('output').forEach((o,i)=>o.textContent=[money(budget),roas+'x',margin+'%'][i])
    const profit=budget*(roas*margin/100-1)
    $('.results').innerHTML=`Estimated monthly profit<strong>${money(profit)}</strong>Revenue<strong>${money(budget*roas)}</strong>Return on investment<strong>${Math.round(profit/budget*100)}%</strong>Before fixed costs and taxes.`
  }
  inputs.forEach(i=>i.oninput=calculate)
  calculate()
  const billing=all('.switch button')
  billing.forEach((b,i)=>b.onclick=()=>{
    pressed(billing,i)
    all('[data-price]').forEach(el=>{
      const price=+el.dataset.price
      el.textContent=money(i?price*10/12:price)
      el.nextElementSibling.textContent=i?money(price*10)+' billed annually':'Billed monthly'
    })
  })
}
