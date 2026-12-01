// Axonometric drawing of the application, network and data layers.
const canvas = document.querySelector('#blueprint');
const pen = canvas.getContext('2d');
pen.scale(2, 2);
const project = ([x, y, z]) => [228 + (x - y) * .89, 240 + (x + y) * .43 - z];

function path(points, fill, stroke, width = 1, close = true) {
  pen.beginPath();
  points.map(project).forEach(([x, y], i) => i ? pen.lineTo(x, y) : pen.moveTo(x, y));
  if (close) pen.closePath();
  if (fill) { pen.fillStyle = fill; pen.fill(); }
  if (stroke) { pen.lineWidth = width; pen.strokeStyle = stroke; pen.stroke(); }
}

function slab(z, r, depth, top, left, right) {
  path([[-r,r,z],[r,r,z],[r,r,z-depth],[-r,r,z-depth]],left,'#498bb8');
  path([[r,r,z],[r,-r,z],[r,-r,z-depth],[r,r,z-depth]],right,'#4380ab');
  path([[-r,-r,z],[r,-r,z],[r,r,z],[-r,r,z]],top,'#387eae',1.3);
}

// Floor grid, alignment guides and etched traces.
for (let i = -168; i <= 168; i += 24) {
  path([[i,-165,0],[i,165,0]],null,'#bdd9e8',.55,false);
  path([[-165,i,0],[165,i,0]],null,'#bdd9e8',.55,false);
}
slab(26,75,13,'#a7d6f3','#67a6ce','#4088b9');
for (let x = -62; x <= 60; x += 9)
  path([[x,75,21],[x+4,75,21]],null,'#e0f5ff',1.8,false);
pen.setLineDash([3,4]);
for (const x of [-71,71]) for (const y of [-71,71])
  path([[x,y,27],[x,y,151]],null,'#609bbf',.8,false);
pen.setLineDash([]);
slab(73,70,7,'#d2ecfb','#99c9e6','#76b2da');
for (let i = -3; i <= 3; i++) {
  const y = i*11;
  path([[-60,y,74],[-31,y,74],[-16,y+8,74],[24,y+8,74],[41,y,74],[62,y,74]],null,'#589ec9',1,false);
}
slab(122,61,6,'#edfaff','#b9e5fa','#8dc3e5');
slab(125,32,3,'#a3d8f4','#99c9e6','#76b2da');

// Upright shield with a bevel and an inset engraved check.
const outline = [[-38,193],[-22,193],[0,202],[22,193],[38,193],[36,158],[30,146],[18,134],[0,123],[-18,134],[-30,146],[-36,158]];
function shield(ratio, offset, fill, stroke) {
  path(outline.map(([x,z]) => [x*ratio,offset,163+(z-163)*ratio]),fill,stroke);
}
shield(1,-7,'#397fab','#4087b5');
shield(1,0,'#78bde7','#347ca9');
shield(.87,.5,'#d8f3ff','#f6fdff');
shield(.74,1,'#b1e1fc','#74b3da');
path([[-15,2,164],[-4,2,154],[17,2,177]],null,'#3279a8',4,false);

pen.fillStyle='#43799e';
pen.font='10px Consolas, monospace';
for (const [label,start,end] of [['APP',[62,-43,123],[108,62]],['NET',[69,-34,74],[360,150]],['DATA',[74,-34,25],[355,227]]]) {
  const [x,y] = project(start);
  const [tx,ty] = end;
  const direction = tx < x ? -1 : 1;
  pen.beginPath();pen.moveTo(x,y);pen.lineTo(tx-direction*14,ty);pen.lineTo(tx,ty);
  pen.strokeStyle='#77a9c8';pen.lineWidth=.8;pen.stroke();
  pen.textAlign=direction < 0 ? 'right' : 'left';pen.fillText(label,tx+direction*4,ty+3);
}
