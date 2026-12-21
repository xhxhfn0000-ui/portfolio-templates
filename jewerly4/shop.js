const items = [
  { shot:'sapphire-necklace-worn.png', name:'Midnight Sapphire Pendant', price:2450, info:'Oval sapphire, diamond halo and 18k yellow gold. 45 cm chain.', tags:'목걸이 사파이어 necklace' },
  { shot:'sapphire-worn.png', name:'Midnight Sapphire Ring', price:890, info:'Oval sapphire with a diamond halo on a slender yellow gold band.', tags:'반지' },
  { shot:'earrings.jpg', name:'Perle Earrings', price:720, info:'Freshwater pearl drops on 18k yellow gold hoops.', tags:'귀걸이' },
  { shot:'bangle.jpg', name:'Torsade Bangle', price:1350, info:'Twisted 18k yellow gold. Inner diameter 62 mm.', tags:'팔찌 bracelet' }
]
const ids = items.map((_,i) => i)
const money = n => '$' + n.toLocaleString('en-US')
const drawer = document.querySelector('#drawer')
const panel = document.querySelector('#panel')
const products = document.querySelector('#products')
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
// A bag entry is a product index, or a bespoke piece: {p: index, price, spec: ['Rose gold', ...]}.
const bespokeEntry = e => e !== null && typeof e === 'object' && ids.includes(e.p) && Number.isFinite(e.price)
  && Array.isArray(e.spec) && e.spec.every(s => typeof s === 'string')
const entryIndex = e => typeof e === 'number' ? e : e.p
const entryPrice = e => typeof e === 'number' ? items[e].price : e.price
function storedList(key, allowBespoke = false) {
  try {
    const list = JSON.parse(localStorage.getItem(key))
    if (Array.isArray(list)) return list.filter(i => ids.includes(i) || (allowBespoke && bespokeEntry(i)))
  } catch { /* The local file viewer may block storage. */ }
  return []
}
let saved = storedList('elanSaved')
const cart = storedList('elanCart', true)

function update() {
  try {
    localStorage.elanSaved = JSON.stringify(saved)
    localStorage.elanCart = JSON.stringify(cart)
  } catch { /* Keep the bag and wishlist available for this visit. */ }
  document.querySelector('#count').textContent = cart.length || ''
}

function photo(i, wearable = false, imageFile = items[i].shot, productImage = null) {
  const image = wearable ? `<img src="campaign/${imageFile}" alt="">` : ''
  const productStyle = productImage ? 'background-image:url(campaign/'+productImage+');background-size:cover;background-position:70% 50%;' : ''
  return `<span class="photo" style="${productStyle}--pos:${i%2*100}% ${Math.floor(i/2)*100}%">${image}</span>`
}

function cards(list, featured = false) {
  return list.map(i => `<button class="card" data-product="${i}" onclick="detail(${i})">
    ${photo(i,true,featured && i===1 ? 'sapphire-ring-still.png' : items[i].shot)}<span class="card-caption"><strong>${items[i].name}</strong><span>${money(items[i].price)}</span></span>
  </button>`).join('')
}

update()
products.innerHTML = cards([1,0,3,2],true)
const reveal = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue
    reveal.unobserve(entry.target)
    if (reducedMotion.matches || entry.target.closest('.pinned')) continue
    entry.target.animate([{opacity:0, transform:'translateY(32px)'}, {opacity:1, transform:'none'}], {
      duration:780, delay:90 * entry.target.dataset.order, fill:'backwards', easing:'cubic-bezier(.21,.69,.21,1)'
    })
  }
})
Array.from(products.children).forEach((card,i) => {
  card.dataset.order = i
  reveal.observe(card)
})

function show(title,html) {
  panel.innerHTML = '<h2>' + title + '</h2>' + html
  if (!drawer.open) drawer.showModal()
  drawer.scrollTop = 0
}
drawer.onclick = e => {
  if (e.clientX < drawer.getBoundingClientRect().left) drawer.close()
}

function menu() {
  show('AURÉLLE', `<a class="row" href="#collection" onclick="drawer.close()">Collection ↘</a>
    ${ids.map(i => `<button class="row" onclick="detail(${i})">${items[i].name}</button>`).join('')}
    <button class="row" onclick="story()">Craft</button>`)
}

function story() {
  show('The Craft', `<img width="100%" src="hero.jpg" alt="Emerald pendant">
    <p>Each design begins with the shape of a stone. For Midnight Sapphire, a slender rim of diamonds follows the oval cut, catching light along the edge of the blue facets.</p>
    <button class="solid" onclick="detail(0)">Discover Midnight Sapphire</button>`)
}

function detail(i) {
  const {name,price,info} = items[i]
  show(name, `<button class="detail-photo" aria-pressed="false" aria-label="Show ${name} on model">
      ${photo(i,true,items[i].shot,i===1 ? 'sapphire-ring-still.png' : null)}<span class="switch">On model</span>
    </button>
    <p>${money(price)}</p><p>${info}</p>
    <button class="solid" onclick="cart.push(${i}); update(); bag()">Add to bag</button>
    <button class="row" id="save"></button>`)
  const view = panel.querySelector('.detail-photo')
  view.onclick = () => {
    const worn = view.getAttribute('aria-pressed') !== 'true'
    view.setAttribute('aria-pressed',worn)
    view.querySelector('.switch').textContent = worn ? 'Product view' : 'On model'
  }
  const save = panel.querySelector('#save')
  const label = () => save.textContent = saved.includes(i) ? 'Remove from wishlist' : 'Save to wishlist'
  label()
  save.onclick = () => {
    saved = saved.includes(i) ? saved.filter(x => x !== i) : [...saved,i]
    update()
    label()
  }
}

function favorites() {
  show('Wishlist',saved.length ? '<div class="grid">' + cards(saved) + '</div>' : 'Your wishlist is empty.')
}

function findPieces() {
  show('Search','<input type="search" placeholder="Search jewelry" aria-label="Search jewelry"><div class="grid">' + cards(ids) + '</div>')
  const input = panel.querySelector('input')
  input.focus()
  input.oninput = () => {
    const term = input.value.trim().toLowerCase()
    const results = ids.filter(i => Object.values(items[i]).join(' ').toLowerCase().includes(term))
    panel.querySelector('.grid').innerHTML = cards(results) || 'No pieces found.'
  }
}

function bag() {
  const rows = cart.map((entry,k) => {
    const i = entryIndex(entry)
    const spec = typeof entry === 'number' ? '' : '<small class="bag-spec">Bespoke · ' + entry.spec.map(esc).join(' · ') + '</small>'
    return `<div class="row">
    ${photo(i)}<span class="bag-item"><span>${items[i].name}</span>${spec}<span>${money(entryPrice(entry))}</span></span>
    <button onclick="cart.splice(${k},1); update(); bag()">Remove</button>
  </div>`
  }).join('')
  const subtotal = cart.reduce((n,entry) => n + entryPrice(entry),0)
  show('Shopping bag',cart.length ? `${rows}<p>Subtotal　${money(subtotal)}</p>
    <a class="solid" href="#collection" onclick="drawer.close()">Continue shopping</a>` : 'Your bag is empty.')
}
