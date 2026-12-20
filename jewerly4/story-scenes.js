// 컬렉션 다음 장면: 카드에 커서를 올리지 않고 스크롤할 때 이어진다.
// 원석(사파이어 → 원석 4종) → 각인(A&E가 새겨짐) → 선물(열린 상자 → 리본) → 배송.
// 사진은 ChatGPT 시안(images/scenes/). 모든 움직임은 past(컬렉션 끝을 지나 스크롤한 화면 수) 하나로
// 계산하므로 위로 올리면 그대로 되돌아간다.
function createStoryScenes({pinned, header, fade}) {
  const section = pinned.querySelector('.story-scenes')
  const frames = [...section.querySelectorAll('.story-frame')]
  const copies = [...section.querySelectorAll('.story-copy')]
  const engraving = frames[2]
  // 첫 장면에서 동그란 버튼으로 원석을 바꿔 본다(시안 2). 선택은 사진 4장을 겹쳐 두고 하나만 보이게 한다.
  const alts = [...frames[0].querySelectorAll('.gem-alt')]
  const pickButtons = [...copies[0].querySelectorAll('.gem-pick button')]
  const pickName = copies[0].querySelector('.gem-name')
  const stones = [
    ['Midnight Sapphire','스리랑카'], ['Verdant Emerald','콜롬비아'], ['Crimson Ruby','미얀마'], ['Brilliant Diamond','GIA 감정서']
  ]
  function pick(i) {
    alts.forEach(img => img.classList.toggle('on',Number(img.dataset.stone)===i))
    pickButtons.forEach((b,j) => b.setAttribute('aria-pressed',j===i))
    pickName.innerHTML = '<b>'+stones[i][0]+'</b> '+stones[i][1]
  }
  pickButtons.forEach((b,i) => b.addEventListener('click',() => pick(i)))
  section.addEventListener('keydown',event => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key) || copies[0].inert) return
    const now = pickButtons.findIndex(b => b.getAttribute('aria-pressed')==='true')
    pick((now+(event.key==='ArrowRight'?1:3))%4)
  })
  const HOLD = .3       // 이만큼은 컬렉션을 그대로 둔다(카드에 커서를 올려 맞춤 제작으로 갈 수 있는 구간).
  const LENGTH = 5.8
  // 장면마다 [나타나기 시작, 다 나타남, 사라지기 시작, 다 사라짐] (화면 수)
  const times = [
    [.45,1.05,1.5,1.85],
    [1.45,1.75,2.3,2.65],
    [2.3,2.65,3.45,3.8],
    [3.45,3.8,4.15,4.5],
    [4.15,4.5,4.85,5.2],
    [4.98,5.14,99,99]
  ]

  // 선물 장면(시안 3): 열린 상자 → 뚜껑이 닫히는 중간 사진들 → 닫힌 상자 → 리본. 사진 한 장씩 위에 겹쳐 올려서
  // (아래 사진은 그대로) 겹치는 순간에도 흐려지지 않고 뚜껑이 연속으로 움직이는 것처럼 보인다.
  const gift = frames[3]
  const giftImgs = [...gift.querySelectorAll('.gift-img')]
  const ribbon = giftImgs.pop()
  const steps = section.querySelector('.gift-steps')
  const stepItems = [...steps.querySelectorAll('li')]
  const CLOSE = [3.85,4.4], TIE = [4.45,4.8], GIFT_OUT = [5.15,5.3]
  function renderGift(past) {
    const closing = fade(past,CLOSE[0],CLOSE[1])
    // 느리게 시작해 느리게 끝나게 다듬는다(뚜껑이 툭 떨어지지 않도록).
    const eased = closing*closing*(3-2*closing)*(giftImgs.length-1)
    giftImgs.forEach((img,k) => { img.style.opacity = k===0 ? 1 : Math.min(1,Math.max(0,eased-k+1)) })
    ribbon.style.opacity = fade(past,TIE[0],TIE[1])
    gift.style.opacity = fade(past,times[3][0],times[3][1])*(1-fade(past,GIFT_OUT[0],GIFT_OUT[1]))
    // 담기 → 닫기 → 묶기 진행 표시
    steps.style.opacity = fade(past,times[3][0],times[3][1])*(1-fade(past,4.8,4.98))
    steps.style.setProperty('--gp',fade(past,times[3][1],TIE[1]))
    stepItems.forEach((li,k) => li.classList.toggle('on',k===(past<CLOSE[0] ? 0 : past<TIE[0] ? 1 : 2)))
  }

  function render(past) {
    const on = past>HOLD
    section.hidden = !on
    if (!on) return
    section.style.setProperty('--header',header.offsetHeight+'px')
    section.style.setProperty('--wash',fade(past,HOLD,.85))
    times.forEach(([a,b,c,d],i) => {
      const visible = fade(past,a,b)*(1-fade(past,c,d))
      const life = fade(past,a,Math.min(d,c+.35))
      const frame = frames[i], copy = copies[i]
      frame.style.opacity = i===4 ? 0 : visible
      copy.style.opacity = fade(past,a+.2,b+.05)*(1-fade(past,c-.06,c+.1))
      copy.style.setProperty('--lift',1-fade(past,a+.12,b))
      if (i===0) copy.inert = Number(copy.style.opacity)<.55
      if (i===0) {
        // 컬렉션에서 사파이어 하나만 남아 커지며 돈다.
        const grow = fade(past,a,b+.25)
        // 다음 장면으로 넘어갈 때는 줄어들며 받침대 위 첫 번째 사파이어 자리로 내려앉는다.
        const settle = fade(past,c-.05,d)
        const w = frame.offsetWidth, h = frame.offsetHeight, unit = frame.parentElement.clientWidth/100
        const from = {x:6*unit, y:60*(1-grow)}
        const to = {x:9*unit+(.25-.5)*w*.9, y:(.56-.5)*h*.9+(.5-.47)*h*.44}
        // 다음 장면의 첫 원석은 사파이어이므로, 다른 원석을 골랐다면 내려앉는 동안 사파이어로 돌아온다.
        frame.style.setProperty('--alt',1-fade(settle,0,.5))
        frame.style.setProperty('--scale',(.55+.45*grow)*(1-.56*settle))
        frame.style.setProperty('--turn',((-10*(1-grow)+3*fade(past,b,d))*(1-settle))+'deg')
        frame.style.setProperty('--x',(from.x+(to.x-from.x)*settle)+'px')
        frame.style.setProperty('--y',(from.y+(to.y-from.y)*settle)+'px')
        frame.style.opacity = fade(past,a,b)*(1-fade(past,d-.12,d))
      } else {
        frame.style.setProperty('--scale',1.06-.06*life)
      }
    })
    renderGift(past)
    // 각인: 흐리게 덮은 글자 부분이 왼쪽부터 걷히면서 새겨지고, 끝에 빛이 지나간다.
    const carve = fade(past,2.75,3.3)
    engraving.style.setProperty('--cut',(carve*100)+'%')
    engraving.style.setProperty('--edge',carve)
    engraving.style.setProperty('--spark',Math.sin(carve*Math.PI)*.95)
  }

  return {render, hold:HOLD, length:LENGTH}
}
