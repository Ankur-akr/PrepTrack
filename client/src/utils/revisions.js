export const ratings = ['Again', 'Good', 'Easy'];

export function intervalDays(previous, rating) {
  if (!ratings.includes(rating)) throw new Error('Choose a confidence rating');
  if (rating === 'Again') return 1;
  const days = rating === 'Good' ? Math.max(3, previous * 2) : Math.max(7, previous * 3);
  return Math.min(90, days);
}

export function reviewQueue(problems, today) {
  const start = new Date(today);
  start.setHours(0, 0, 0, 0);
  return problems.filter(p => p.status === 'Revision').map(problem => {
    const last = problem.lastRevised;
    const due = new Date(last?.toDate?.() ?? last);
    if (!problem.reviewDays || !last || !Number.isFinite(due.getTime())) {
      due.setTime(start.getTime());
    } else {
      due.setHours(0, 0, 0, 0);
      due.setDate(due.getDate() + problem.reviewDays);
    }
    const group = due < start ? 'Overdue' : due > start ? 'Upcoming' : 'Today';
    return { problem, due, group };
  }).sort((a, b) => a.due - b.due);
}

export function reviewUpdate(problem, expectedCount = 0, rating, now) {
  if (problem.status !== 'Revision' || (problem.revisionCount ?? 0) !== expectedCount) {
    throw new Error('This problem changed. Refresh the page before reviewing again.');
  }
  const changes = { revisionCount: expectedCount + 1, lastRevised: now };
  if (rating === 'Done') return { ...changes, status: 'Solved' };
  return { ...changes, confidence: rating, reviewDays: intervalDays(problem.reviewDays ?? 0, rating) };
}
