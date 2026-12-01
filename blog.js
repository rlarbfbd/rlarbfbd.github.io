const { todos, posts } = window.blogData;
function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}
for (const task of todos) {
  const row = element('li', task.text);
  row.prepend(element('span', task.done ? '☑ ' : '☐ '));
  row.setAttribute('aria-label', (task.done ? '완료 ' : '진행 중 ') + task.text);
  document.querySelector('#todos').append(row);
}
if (!todos.length) document.querySelector('#todos').append(element('li', '등록된 할 일이 없습니다.'));
for (const post of posts) {
  const row = element('details', '');
  const heading = element('summary', post.title);
  heading.prepend(element('time', post.date));
  row.append(heading, element('p', post.body));
  document.querySelector('#posts').append(row);
}
if (!posts.length) document.querySelector('#posts').append(element('p', '아직 등록된 기록이 없습니다.'));
