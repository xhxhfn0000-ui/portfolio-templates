// 컬렉션 다음 장면: 카드에 커서를 올리지 않고 스크롤할 때 이어진다.
// 원석(사파이어 → 원석 4종) → 각인(A&E가 새겨짐) → 선물(열린 상자 → 리본) → 배송.
// 사진은 ChatGPT 시안(images/scenes/). 모든 움직임은 past(컬렉션 끝을 지나 스크롤한 화면 수) 하나로
// 계산하므로 위로 올리면 그대로 되돌아간다.
function createStoryScenes({pinned, header, fade}) {
  const section = pinned.querySelector('.story-scenes')
  const frames = [...section.querySelectorAll('.story-frame')]
  const copies = [...section.querySelectorAll('.story-copy')]
  const engraving = frames[2]
  const HOLD = .3       // 이만큼은 컬렉션을 그대로 둔다(카드에 커서를 올려 맞춤 제작으로 갈 수 있는 구간).
  const LENGTH = 5.8
  // 장면마다 [나타나기 시작, 다 나타남, 사라지기 시작, 다 사라짐] (화면 수)
  const times = [
    [.45,1.05,1.5,1.85],
    [1.45,1.75,2.3,2.65],
    [2.3,2.65,3.45,3.8],
    [3.45,3.8,4.15,4.5],
    [4.15,4.5,4.85,5.2],
    [4.85,5.2,99,99]
  ]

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
      frame.style.opacity = visible
      copy.style.opacity = fade(past,a+.12,b)*(1-fade(past,c,c+.2))
      copy.style.setProperty('--lift',1-fade(past,a+.12,b))
      if (i===0) {
        // 컬렉션에서 사파이어 하나만 남아 커지며 돈다.
        const grow = fade(past,a,b+.25)
        // 다음 장면으로 넘어갈 때는 줄어들며 받침대 위 첫 번째 사파이어 자리로 내려앉는다.
        const settle = fade(past,c-.05,d)
        const w = frame.offsetWidth, h = frame.offsetHeight, unit = frame.parentElement.clientWidth/100
        const from = {x:6*unit, y:60*(1-grow)}
        const to = {x:9*unit+(.25-.5)*w*.9, y:(.56-.5)*h*.9+(.5-.47)*h*.44}
        frame.style.setProperty('--scale',(.55+.45*grow)*(1-.56*settle))
        frame.style.setProperty('--turn',((-10*(1-grow)+3*fade(past,b,d))*(1-settle))+'deg')
        frame.style.setProperty('--x',(from.x+(to.x-from.x)*settle)+'px')
        frame.style.setProperty('--y',(from.y+(to.y-from.y)*settle)+'px')
        frame.style.opacity = fade(past,a,b)*(1-fade(past,d-.12,d))
      } else {
        frame.style.setProperty('--scale',1.06-.06*life)
      }
    })
    // 각인: 흐리게 덮은 글자 부분이 왼쪽부터 걷히면서 새겨지고, 끝에 빛이 지나간다.
    const carve = fade(past,2.75,3.3)
    engraving.style.setProperty('--cut',(carve*100)+'%')
    engraving.style.setProperty('--edge',carve)
    engraving.style.setProperty('--spark',Math.sin(carve*Math.PI)*.95)
  }

  return {render, hold:HOLD, length:LENGTH}
}
