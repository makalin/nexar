export default function mountCounter(element: HTMLElement, props: { initial?: number; step?: number }) {
  let count = Number(props.initial ?? 0);
  const step = Number(props.step ?? 1);

  function render() {
    element.innerHTML = `
      <div class="counter">
        <button type="button" data-action="decrement">-</button>
        <output>${count}</output>
        <button type="button" data-action="increment">+</button>
      </div>
    `;

    const decrement = element.querySelector('[data-action="decrement"]');
    const increment = element.querySelector('[data-action="increment"]');

    decrement?.addEventListener("click", () => {
      count -= step;
      render();
    });

    increment?.addEventListener("click", () => {
      count += step;
      render();
    });
  }

  render();
}
