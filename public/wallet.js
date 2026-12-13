const deck = document.querySelector('.deck')
const cards = [...deck.querySelectorAll('button')]
const records = [...document.querySelectorAll('.printer article')]
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
const narrow = matchMedia('(max-width: 930px)')
const printer = document.querySelector('.printer')

function printReceipt(record) {
  record.getAnimations().forEach(animation => animation.cancel())
  if (reduceMotion.matches) return
  record.animate(
    [{clipPath:'inset(0 -12px 96% 0)'},{clipPath:'inset(0 -12px -12px -12px)'}],
    {duration:460,easing:'ease-out'}
  )
}

function select(index, source) {
  const active = cards.find(card => card.dataset.index === String(index))
  const record = records[index]
  const before = new Map(cards.map(card => [card, card.getBoundingClientRect().top]))
  deck.append(active)
  cards.forEach(card => card.setAttribute('aria-pressed', String(card === active)))
  records.forEach(article => { article.hidden = article !== record })
  if (!source) return
  const motion = !reduceMotion.matches
  if (motion) {
    cards.forEach(card => {
      const dy = before.get(card) - card.getBoundingClientRect().top
      if (dy) card.animate([{transform:'translateY('+dy+'px)'},{transform:'translateY(0)'}], {duration:360,easing:'cubic-bezier(.16,.76,.35,1)'})
    })
    printReceipt(record)
  }
  if (source==='next' || narrow.matches) {
    record.focus({preventScroll:true})
    printer.scrollIntoView({block:'start',behavior:motion?'smooth':'instant'})
  } else {
    active.focus({preventScroll:true})
    if (printer.getBoundingClientRect().top < 0) window.scrollTo({top:0,behavior:motion?'smooth':'instant'})
  }
}

cards.forEach(card => card.addEventListener('click', () => select(Number(card.dataset.index),'card')))
deck.addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
  const delta = event.key === 'ArrowLeft' ? -1 : 1
  const current = Number(event.target.closest('button').dataset.index)
  event.preventDefault()
  select((current + delta + cards.length) % cards.length, 'card')
})
document.querySelectorAll('.next').forEach(button => button.addEventListener('click', () => select(Number(button.dataset.next),'next')))
document.getElementById('print').addEventListener('click', () => window.print())
select(0)
document.documentElement.classList.add('interactive')

const reader = document.getElementById('reader')
appearance.apply()
reader.hidden = false

function isDark() {
  return reader.getAttribute('aria-checked') === 'true'
}

function setDark(dark) {
  if (dark === isDark()) return
  appearance.set(dark ? 'dark' : 'light')
  const record = records.find(article => !article.hidden)
  if (record.getBoundingClientRect().top < innerHeight) printReceipt(record)
}

let swipe = null
let dragged = false
reader.addEventListener('click', event => {
  // Browsers also send a click after a captured drag.
  if (event.detail === 0 || !dragged) setDark(!isDark())
  dragged = false
})
reader.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
  event.preventDefault()
  setDark(event.key === 'ArrowRight')
})
reader.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || swipe) return
  const travel = reader.clientWidth - reader.querySelector('.reader-card').offsetWidth
  dragged = false
  swipe = {id:event.pointerId, x:event.clientX, start:isDark() ? travel : 0, travel}
  reader.setPointerCapture(event.pointerId)
})
reader.addEventListener('pointermove', event => {
  if (swipe?.id !== event.pointerId) return
  const dx = event.clientX - swipe.x
  if (!dragged && Math.abs(dx) < 4) return
  dragged = true
  reader.dataset.dragging = ''
  const offset = Math.min(swipe.travel, Math.max(0, swipe.start + dx))
  reader.style.setProperty('--drag', offset + 'px')
})
function finishSwipe(event) {
  if (swipe?.id !== event.pointerId) return
  const {start, travel, x} = swipe
  swipe = null
  delete reader.dataset.dragging
  reader.style.removeProperty('--drag')
  if (dragged && event.type === 'pointerup') setDark(start + event.clientX - x >= travel / 2)
}
reader.addEventListener('pointerup', finishSwipe)
reader.addEventListener('pointercancel', finishSwipe)
reader.addEventListener('lostpointercapture', finishSwipe)
