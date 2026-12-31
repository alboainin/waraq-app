// Privacy, terms and support: say which section is being read, open a question that was linked to, and print every answer.
// Everything here is an extra. Without it the contents are a plain list and the questions still open.
{
  const lists = [...document.querySelectorAll(".contents")].map((nav) => {
    const links = [...nav.querySelectorAll("a")];
    const button = nav.querySelector("button"), now = nav.querySelector(".now");
    return { nav, links, button, now, title: now.textContent, heads: links.map((link) => document.getElementById(link.hash.slice(1))) };
  });
  const setOpen = ({ nav, button }, open) => {
    nav.classList.toggle("open", open);
    button.setAttribute("aria-expanded", String(open));
  };

  let followed = null; // the section a link just led to; near the foot of the page it may not reach the top
  let frame = 0;
  const mark = () => {
    frame = 0;
    const list = lists.find(({ nav }) => nav.offsetParent);
    if (!list) return;
    const line = Math.max(parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) + 24, innerHeight * 0.3);
    const atEnd = scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    let current = atEnd ? list.heads.length - 1 : list.heads.findLastIndex((head) => head.getBoundingClientRect().top < line);
    if (list.heads.includes(followed)) current = list.heads.indexOf(followed);
    list.links.forEach((link, index) => {
      if (index !== current) return link.removeAttribute("aria-current");
      if (link.hasAttribute("aria-current")) return;
      link.setAttribute("aria-current", "true");
      const { top, bottom } = link.getBoundingClientRect(), box = list.nav.getBoundingClientRect();
      if (top < box.top) list.nav.scrollTop -= box.top - top + 20;
      else if (bottom > box.bottom && innerWidth >= 1000) list.nav.scrollTop += bottom - box.bottom + 20;
    });
    list.now.textContent = current < 0 ? list.title : list.links[current].textContent.trim();
  };
  const soon = () => { frame ||= requestAnimationFrame(mark); };

  const follow = () => {
    const target = document.getElementById(location.hash.slice(1));
    if (target?.matches("details")) target.open = true;
    followed = target?.matches("details") ? null : target;
    soon();
  };

  for (const list of lists) {
    const isOpen = () => list.nav.classList.contains("open");
    list.button.addEventListener("click", () => setOpen(list, !isOpen()));
    list.nav.addEventListener("click", (event) => {
      const link = event.target.closest("a");
      if (!link) return;
      setOpen(list, false);
      followed = document.getElementById(link.hash.slice(1));
      soon();
    });
    list.nav.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || !isOpen()) return;
      setOpen(list, false);
      list.button.focus();
    });
    for (const type of ["pointerdown", "focusin"]) {
      document.addEventListener(type, (event) => { if (isOpen() && !list.nav.contains(event.target)) setOpen(list, false); });
    }
  }
  for (const type of ["wheel", "touchmove", "keydown"]) addEventListener(type, () => { followed = null; }, { passive: true });
  addEventListener("scroll", soon, { passive: true });
  addEventListener("resize", soon);
  addEventListener("hashchange", follow);
  document.addEventListener("waraq:language", () => { followed = null; soon(); });

  const questions = [...document.querySelectorAll(".doc details")];
  for (const question of questions) {
    // An opened question puts its own link in the address, ready to share or refresh.
    question.querySelector("summary").addEventListener("click", () => {
      if (!question.open) history.replaceState(null, "", `#${question.id}`);
    });
    // The same question stays open in the other language.
    question.addEventListener("toggle", () => {
      const twin = document.getElementById(question.id.startsWith("ar-") ? question.id.slice(3) : `ar-${question.id}`);
      if (twin && !printing) twin.open = question.open;
    });
  }
  let printing = null;
  addEventListener("beforeprint", () => {
    printing = questions.filter((question) => !question.open);
    for (const question of printing) question.open = true;
  });
  addEventListener("afterprint", () => {
    for (const question of printing ?? []) question.open = false;
    printing = null;
  });

  follow();
}
