export function currentWeek() { return Math.floor((Date.now() - Date.UTC(2027,0,4)) / 604800000); }
export function communityPrompt() {
  const questions = [
    'What are you working towards this month?',
    'What is one challenge you would like help with?',
    'What is one small step you took towards your goal?',
    'What would you tell someone starting your journey?'
  ];
  return questions[((currentWeek() % questions.length) + questions.length) % questions.length];
}
export function validate(input) {
  if (!input || typeof input !== 'object') return null;
  const clean = (value, max) => typeof value === 'string' && value.trim().length <= max ? value.trim() : null;
  const name = clean(input.name,60), email = clean(input.email,254)?.toLowerCase();
  const country = clean(input.country,80), answer = clean(input.answer ?? '',600);
  if (!name || !country || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !['member','mentor','both'].includes(input.role) || answer === null || input.consent !== true) return null;
  return {name,email,country,role:input.role,answer};
}
