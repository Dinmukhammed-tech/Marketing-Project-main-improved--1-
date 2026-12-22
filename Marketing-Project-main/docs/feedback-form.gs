// Creates the testing form in your Google Drive.
// 1. Open https://script.google.com > New project.  2. Paste this file.
// 3. Put your deployed link in SITE_URL.  4. Press Run and allow access.
// 5. Open "Execution log": it prints the link to send to testers.
const SITE_URL = 'PASTE_YOUR_DEPLOYED_LINK_HERE';

function createForm() {
  if (!/^https:\/\//.test(SITE_URL)) throw new Error('Put your https:// link into SITE_URL first.');
  const form = FormApp.create('CV Fit KZ — user test (round 2)');
  form.setDescription(
    'Open CV Fit KZ: ' + SITE_URL + '\n\n' +
    'Task (about 5 minutes): add a CV (or press "Use a sample CV"), add a vacancy (or "Use a sample"), ' +
    'press "Check my CV", then answer below.\n' +
    'Задание (около 5 минут): добавьте резюме (или пример) и вакансию (или пример), нажмите "Check my CV" и ответьте на вопросы.\n\n' +
    'We do not collect names or contacts. Мы не собираем имена и контакты.'
  );
  const choice = (title, options) =>
    form.addMultipleChoiceItem().setTitle(title).setChoiceValues(options).setRequired(true);
  const scale = (title) =>
    form.addScaleItem().setTitle(title).setBounds(1, 5).setRequired(true);

  const consent = form.addMultipleChoiceItem().setRequired(true)
    .setTitle('I agree that my anonymous answers are used in a student project / Согласен(а) на использование анонимных ответов');
  const questions = form.addPageBreakItem().setTitle('Your experience / Ваш опыт');
  consent.setChoices([
    consent.createChoice('Yes / Да', questions),
    consent.createChoice('No / Нет', FormApp.PageNavigationType.SUBMIT),
  ]);

  choice('Who are you? / Кто вы?', ['Final-year student', 'Recent graduate', 'Student, not final year', 'Other']);
  choice('Are you applying or planning to apply for a job or internship? / Подаётесь или планируете?', ['Yes', 'No']);
  choice('Which CV did you use? / Какое резюме?', ['My own CV', 'Sample CV']);
  choice('Did you reach the result? / Дошли до результата?', ['Yes, without help', 'Yes, with help', 'No']);
  scale('How clear was it? / Насколько понятно? (1–5)');
  scale('How much do you trust the result? / Насколько доверяете? (1–5)');
  scale('How useful was it? / Насколько полезно? (1–5)');
  choice('What does "Not found in CV" mean? / Что значит "Not found in CV"?', [
    'I do not have this skill / У меня нет этого навыка',
    'My CV text does not show it / В тексте резюме это не видно',
    'The employer rejected me / Работодатель мне отказал',
    'I do not know / Не знаю',
  ]);
  form.addParagraphTextItem().setTitle('What will you change in your CV after this? / Что измените в резюме?');
  form.addParagraphTextItem().setTitle('What was unclear or wrong? / Что было непонятно или неверно?');
  choice('Price you would pay for a detailed report / Сколько заплатили бы за подробный отчёт?',
    ['500 ₸', '1,000 ₸', '2,000 ₸', 'Only if free / Только бесплатно']);

  Logger.log('Send to testers: ' + form.getPublishedUrl());
  Logger.log('Edit and see answers: ' + form.getEditUrl());
}
