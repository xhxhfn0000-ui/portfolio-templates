const months = [
  [3,'dcd1ed',2],[1,'f3c2cd',0],[4,'ffd5bc',1],[0,'ffca6c',1],
  [6,'f4cdd3',0],[7,'c5daeb',2],[5,'d4dcf8',2],[8,'f8d577',1],
  [2,'e2e6d4',0],[9,'f6b38d',1],[10,'dbb1b8',0],[11,'edbeb2',0]
]
const archive = flowers.concat([
  ['Peony','Paeonia','작약','연분홍 꽃잎이 풍성하게 펼쳐져요. 둥근 봉오리와 활짝 핀 꽃을 함께 꽂아 보세요.'],
  ['Hydrangea','Hydrangea','수국','작은 꽃들이 모여 푸른 구름 같은 한 송이를 만들어요.'],
  ['Sunflower','Helianthus','해바라기','짙은 갈색 중심에서 노란 꽃잎이 햇살처럼 뻗어 나와요.'],
  ['Dahlia','Dahlia','달리아','주황빛 꽃잎이 바깥쪽으로 갈수록 길게 펼쳐져요.'],
  ['Chrysanthemum','Chrysanthemum','국화','깊은 와인색 꽃잎이 안쪽으로 둥글게 말려 있어요.'],
  ['Camellia','Camellia japonica','동백','윤기 나는 초록 잎과 선명한 붉은 꽃잎이 겨울 창가를 밝혀 줘요.']
])
function portrait(i,file,alt){
  return `<div class="portrait" role="img" aria-label="${alt}" style="background-image:url(${file}.png);background-position:${i%3*50}% ${i<3?0:100}%"></div>`
}
const pad=n=>String(n).padStart(2,'0')
if($('#calendar')){
  const root=$('#calendar')
  root.innerHTML=`<div class="spread" aria-live="polite"></div><div class="months">${months.map((_,i)=>`<button aria-label="${i+1}월">${pad(i+1)}</button>`).join('')}</div>`
  function show(m){
    const [id,color,tone]=months[m]
    const [name,latin,ko,desc]=archive[id]
    root.style.backgroundColor='#'+color
    $('.spread').innerHTML=`${portrait(id%6,id<6?'calendar-flowers':'calendar-seasons',ko)}
      <div><small>FLOWER CALENDAR &nbsp; / &nbsp; ${pad(m+1)}</small>
      <h2>${name}</h2><i>${latin}</i><p>${m+1}월의 꽃 · ${ko}<br>${desc}</p>
      <a class="pill" data-tone="${tone}" href="${$("#order") ? "#order" : "order.html?tone="+tone}">비슷한 색감으로 꽃다발 만들기 ${$("#order") ? "↓" : "↗"}</a></div>`
    document.querySelectorAll('.months button').forEach((btn,i)=>{
      btn.setAttribute('aria-pressed',i===m)
      btn.onclick=()=>show(i)
    })
  }
  if ($('#order')) {
    root.addEventListener('click', event => {
      const link = event.target.closest('a[data-tone]')
      if (link) $('#order').dispatchEvent(new CustomEvent('palette', {detail:Number(link.dataset.tone)}))
    })
  }
  show(new Date().getMonth())
}
if($('#order')){
  const tone=Number(new URLSearchParams(location.search).get('tone'))
  const selected=[0,tones[tone]?tone:0,1,0]
  const options=[occasions,tones,budgets.map(price),wraps]
  const labels=['어떤 날을 위한 꽃인가요?','원하는 색감을 골라 주세요.','예산을 선택해 주세요.','어떻게 포장할까요?','선택한 꽃다발을 확인해 주세요.']
  let step=0
  $('#order').innerHTML='<div id="sample"></div><div id="chooser"><h2>Custom <i>Order</i></h2><div id="steps"></div><div id="panel" aria-live="polite"></div></div>'
  function draw(){
    const [a,b,c,d]=selected
    const key=selected.join()
    const summary=options.map((list,i)=>list[selected[i]]).join(' · ')
    if($('#sample').dataset.image!==b+'-'+d){
      $('#sample').dataset.image=b+'-'+d
      $('#sample').innerHTML=portrait(b+d*3,'wraps',tones[b]+' '+wraps[d])
    }
    $('#steps').innerHTML=['기념일','색감','예산','포장','확인'].map((label,i)=>`<button aria-pressed="${step===i}">${pad(i+1)} ${label}</button>`).join('')
    document.querySelectorAll('#steps button').forEach((el,i)=>el.onclick=()=>{step=i;draw()})
    $('#panel').innerHTML=`<p>${labels[step]}</p><div class="choices">${step===4?summary:options[step].map((label,i)=>`<button aria-pressed="${selected[step]===i}">${label}</button>`).join('')}</div>
      <p class="hint">${step===4?'사진은 색감과 포장 예시예요. 예산에 따라 꽃의 양이 달라져요.':summary}</p>
      <div class="row"><button id="back" ${step?'':'disabled'}>← 이전</button><button class="pill" id="next">${step===4?price(budgets[c])+' 담기 ＋':'다음 →'}</button></div>`
    document.querySelectorAll('.choices button').forEach((el,i)=>el.onclick=()=>{
      selected[step]=i;draw();document.querySelectorAll('.choices button')[i].focus({preventScroll:true})
    })
    $('#back').onclick=()=>{step--;draw()}
    $('#next').onclick=()=>{
      if(step<4){step++;draw();return}
      change(customIds.get(key),1)
      $('dialog').showModal()
    }
  }
  $('#order').addEventListener('palette', event => {
    selected[1]=event.detail
    step=0
    draw()
  })
  draw()
}
