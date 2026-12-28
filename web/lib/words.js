const upper = s => s[0].toUpperCase() + s.slice(1)

// What the page tells someone after a refill check. Kept apart from the page so it can be tested.
export function words(r, bottle) {
  const call = 'Call the pharmacy and read them the stamp.'
  if (r.answer === 'yes') return {
    head: 'The stamp matches the bottle.',
    next: `Same medicine and strength${r.found[0]?.ob && bottle.ob ? ', and FDA rates them as interchangeable' : ''}. A new look can just mean a new maker. This goes by what you typed. It can't see the pill, so ask the pharmacy if anything seems off.`
  }
  if (r.answer === 'no') return {
    head: 'This is not what the bottle says.',
    next: `Don't take it yet. The stamp belongs to ${r.found.length > 1 ? 'one of these pills' : 'the pill below'}. ${upper(r.reason)}. ${call}`
  }
  return r.more
    ? { head: 'Turn the pill over.', next: 'What you typed is only part of a stamp. Add what is on the other side and check again. If that is everything on the pill, call the pharmacy.' }
    : { head: 'Can\'t tell.', next: `${upper(r.reason)}. ${call}` }
}
