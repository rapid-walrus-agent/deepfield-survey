// Input handling for keyboard and mouse

export function createInput(canvas) {
  const keys = new Set();
  const mouse = {
    x: 0,
    y: 0,
    worldX: 0,
    worldY: 0,
    clicked: false,
    lastClick: null,
  };

  window.addEventListener('keydown', (e) => {
    keys.add(e.code);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
  });

  if (canvas) {
    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    });

    canvas.addEventListener('mousedown', (e) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.clicked = true;
      mouse.lastClick = { x: mouse.x, y: mouse.y };
    });
  }

  return {
    keys,
    mouse,
    isDown(code) {
      return keys.has(code);
    },
    consumeClick() {
      if (mouse.clicked) {
        mouse.clicked = false;
        return mouse.lastClick;
      }
      return null;
    },
  };
}
