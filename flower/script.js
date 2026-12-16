const $ = selector => document.querySelector(selector)
function moveFlowers(){
  const progress = scrollY / $('#home').offsetHeight
  document.documentElement.style.setProperty('--shift',Math.min(1,Math.max(0,progress/2)))
}

const flowers = [
 ['Iceland Poppy','Papaver nudicaule','아이슬란드 양귀비','햇빛을 머금은 듯한 노란 꽃잎이 부드럽게 휘어진 줄기 끝에서 펼쳐져요.',6500],
 ['Ranunculus','Ranunculus asiaticus','라넌큘러스','겹겹이 포개진 진분홍 꽃잎이 한 장씩 풀리며 둥근 꽃송이가 커져요.',7500],
 ['White Cosmos','Cosmos bipinnatus','화이트 코스모스','흰 꽃잎 사이로 노란 꽃술이 돋보여요. 가는 잎이 가벼운 실루엣을 만들어요.',4500],
 ['Anemone','Anemone coronaria','아네모네','짙은 먹빛 중심을 보랏빛 꽃잎이 감싸요. 한 송이로도 선명한 포인트가 돼요.',6000],
 ['Peach Tulip','Tulipa','피치 튤립','살구빛과 크림색이 섞인 꽃잎이 잔처럼 오목하게 모여 있어요.',5000],
 ['Delphinium','Delphinium','델피니움','긴 줄기를 따라 연한 하늘색 꽃들이 피어요. 키가 큰 화병과 잘 어울려요.',8000]
]
const products = flowers.map(([, , name, , cost]) => ({name, cost}))
const featured = products.length
products.push({name:'Golden Hour', cost:85000})
const price = n => '₩' + n.toLocaleString('ko-KR')
const photo = i => `<div class="photo"><div style="background-position:${i%3*50}% ${i<3?0:100}%"></div></div>`
const detail = Number(new URLSearchParams(location.search).get('flower')) - 1
if ($('#home')) {
  $('#add').onclick = () => {change(featured,1);$('dialog').showModal()}
  const month = new Date().getMonth()+1
  $('#month').textContent = month+'월의 꽃'
  const onScroll = () => {
    moveFlowers()
    $('header').classList.toggle('light',$('#shop').getBoundingClientRect().top < 55)
  }
  window.addEventListener('scroll',onScroll)
  window.addEventListener("resize",onScroll)
  onScroll()
} else {
  $('header').classList.add('light')
  if ($("#shop") && flowers[detail]) {
    const [name,latin,ko,desc,cost] = flowers[detail]
    document.title = name+' | Floral Muse'
    $('main').innerHTML = `<div class="detail">${photo(detail)}<div><a href="shop.html">← Shop</a><h2>${name}</h2><i>${latin}</i><p>${ko}<br>${desc}</p><div class="row"><button class="pill" id="add">담기 ＋</button>${price(cost)} / 송이</div></div></div>`
    $('#add').onclick = () => {change(detail,1);$('dialog').showModal()}
  }
}
if ($('#grid')) {
  $('#grid').innerHTML = flowers.map(([name,latin,ko,desc,cost],i)=>`
    <a class="product" href="shop.html?flower=${i+1}">${photo(i)}
    <div class="info"><div class="number">0${i+1}</div>
    <h3>${name}</h3><i>${latin}</i><p>${ko} · ${desc}</p>
    <div class="row">${price(cost)} / 송이 <span>↗</span></div></div></a>`).join('')
  const observer = new IntersectionObserver(entries => entries.forEach(entry=>{
    if(entry.isIntersecting){
      entry.target.classList.add('shown')
      observer.unobserve(entry.target)
    }
  }))
  document.querySelectorAll('.product').forEach(el=>observer.observe(el))
}
const occasions = ['생일','기념일','축하','감사','나를 위한 꽃']
const tones = ['로즈 핑크','버터 옐로','라벤더 블루']
const budgets = [50000,80000,120000]
const wraps = ['아이보리 종이','리본만']
const customIds = new Map()
occasions.forEach((event,a)=>tones.forEach((tone,b)=>budgets.forEach((cost,c)=>wraps.forEach((wrap,d)=>{
  customIds.set([a,b,c,d].join(), products.length)
  products.push({name:`맞춤 꽃다발 · ${event} · ${tone} · ${wrap}`,cost})
}))))
const savedCart = JSON.parse(localStorage.getItem('museCart') || '[]')
const cart = products.map((_,i) => savedCart[i] ?? 0)
function change(i,n){
  cart[i]=Math.max(0,cart[i]+n)
  localStorage.setItem('museCart',JSON.stringify(cart))
  render()
}
function render(){
  const count=cart.reduce((a,b)=>a+b,0)
  $('#bag').textContent='Bag ('+count+')'
  $('#items').innerHTML = count ? cart.map((n,i)=>n ? `<div>${products[i].name}<div class="row"><div><button data-id="${i}" aria-label="수량 감소">−</button>${n}<button data-id="${i}" aria-label="수량 증가">+</button></div>${price(n*products[i].cost)}</div></div>`:'').join('')+'합계 '+price(cart.reduce((v,n,i)=>v+n*products[i].cost,0)) : '장바구니가 비어 있어요.'
}
$('#items').onclick=e=>{if(e.target.matches('button'))change(e.target.dataset.id,e.target.textContent==='+'?1:-1)}
$('#bag').onclick=()=>$('dialog').showModal()
render()
window.addEventListener('pageshow',()=>{
  const saved = localStorage.getItem('museCart')
  if(saved) Object.assign(cart,JSON.parse(saved))
  render()
})

// 실제 매장 정보가 확정되면 이곳에서 일괄 변경합니다.
const business = {
  '상호': '플로럴 뮤즈 (Floral Muse)',
  '대표자': '미등록',
  '사업자등록번호': '000-00-00000',
  '통신판매업 신고번호': '미등록',
  '주소': '서울특별시 · 상세 주소 미등록',
  '이메일': 'hello@floralmuse.example',
  '전화': '02-0000-0000',
  '운영시간': '미등록'
}
function businessRows(start,end){
  return Object.entries(business).slice(start,end).map(([label,value]) =>
    `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')
}
document.querySelector('main').insertAdjacentHTML('afterend', `
  <footer>
    <div class="footer-info">
      <a class="wordmark" href="index.html#home">Floral <i>Muse</i></a>
      <div><h3>Business</h3><dl>${businessRows(0,5)}</dl></div>
      <div><h3>Contact</h3><dl>${businessRows(5)}</dl></div>
    </div>
    <div class="footer-end">
      <div>© ${new Date().getFullYear()} Floral Muse</div>
      <div>사업자 정보와 연락처는 시안용 예시입니다.</div>
      <button type="button" id="back-top">맨 위로 ↑</button>
    </div>
  </footer>`)
$('#back-top').onclick=()=>{
  $('.logo').focus({preventScroll:true})
  window.scrollTo({top:0})
}
