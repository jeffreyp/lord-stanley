// Keep footnote links unique when a page lists several posts' excerpts.
(function () {
  var sections = document.querySelectorAll('.footnotes');
  if (sections.length <= 1) return;
  sections.forEach(function (section, idx) {
    var container = section.closest('li, article') || document.body;
    var pfx = 'post' + idx;
    section.querySelectorAll('[id^="fn:"]').forEach(function (el) {
      el.id = pfx + '-' + el.id;
    });
    section.querySelectorAll('a[href^="#fnref:"]').forEach(function (el) {
      el.setAttribute('href', '#' + pfx + '-' + el.getAttribute('href').slice(1));
    });
    container.querySelectorAll('[id^="fnref:"]').forEach(function (el) {
      el.id = pfx + '-' + el.id;
    });
    container.querySelectorAll('a[href^="#fn:"]').forEach(function (el) {
      el.setAttribute('href', '#' + pfx + '-' + el.getAttribute('href').slice(1));
    });
  });
})();

// Sidebar calendar.
(function () {
  var el = document.getElementById('sidebar-calendar-widget');
  if (!el) return;

  var postDates = (el.getAttribute('data-post-dates') || '').split(',').filter(Boolean);
  var baseurl = el.getAttribute('data-baseurl') || '';
  var pageDate = el.getAttribute('data-page-date') || '';

  // Build lookup: { "YYYY-MM": { day: true } }
  var postDateSet = {};
  postDates.forEach(function (d) {
    var parts = d.split('-');
    var key = parts[0] + '-' + parts[1];
    if (!postDateSet[key]) postDateSet[key] = {};
    postDateSet[key][parseInt(parts[2], 10)] = true;
  });

  var currentYear, currentMonth;
  if (pageDate && pageDate.length === 10) {
    var pd = pageDate.split('-');
    currentYear = parseInt(pd[0], 10);
    currentMonth = parseInt(pd[1], 10) - 1;
  } else {
    var now = new Date();
    currentYear = now.getFullYear();
    currentMonth = now.getMonth();
  }

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function render(year, month) {
    var monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                      'July', 'August', 'September', 'October', 'November', 'December'];
    var dayNames = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    var key = year + '-' + pad(month + 1);
    var daysWithPosts = postDateSet[key] || {};
    var firstDow = new Date(year, month, 1).getDay();
    var daysInMonth = new Date(year, month + 1, 0).getDate();

    var html = '<div class="cal-nav">'
      + '<button type="button" data-cal-nav="-1" aria-label="Previous month">‹</button>'
      + '<span class="cal-month-title">' + monthNames[month] + ' ' + year + '</span>'
      + '<button type="button" data-cal-nav="1" aria-label="Next month">›</button>'
      + '</div>'
      + '<table class="cal-table"><thead><tr>';
    dayNames.forEach(function (d) { html += '<th scope="col">' + d + '</th>'; });
    html += '</tr></thead><tbody><tr>';

    for (var i = 0; i < firstDow; i++) html += '<td></td>';
    var col = firstDow;
    for (var day = 1; day <= daysInMonth; day++) {
      if (daysWithPosts[day]) {
        var href = baseurl + '/' + year + '/' + pad(month + 1) + '/' + pad(day) + '/';
        html += '<td><a href="' + href + '">' + day + '</a></td>';
      } else {
        html += '<td>' + day + '</td>';
      }
      col++;
      if (col % 7 === 0 && day < daysInMonth) html += '</tr><tr>';
    }
    while (col % 7 !== 0) { html += '<td></td>'; col++; }
    html += '</tr></tbody></table>';

    el.innerHTML = html;
  }

  el.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-cal-nav]');
    if (!btn) return;
    var delta = parseInt(btn.getAttribute('data-cal-nav'), 10);
    currentMonth += delta;
    if (currentMonth < 0) { currentMonth = 11; currentYear--; }
    if (currentMonth > 11) { currentMonth = 0; currentYear++; }
    render(currentYear, currentMonth);
    el.querySelector('[data-cal-nav="' + delta + '"]').focus();
  });

  render(currentYear, currentMonth);
})();

// Figure lightbox: a click on a figure's image opens the full-size image in an
// overlay on the page instead of navigating away. Esc, the close button or a
// click outside the image closes it. Modified clicks (new tab etc.) and
// browsers without <dialog> fall through to the plain link.
(function () {
  if (!document.querySelector('a.post-figure-link')) return;
  if (typeof HTMLDialogElement !== 'function') return;

  var dialog = document.createElement('dialog');
  dialog.className = 'figure-lightbox';
  dialog.setAttribute('aria-label', 'Image viewer');

  var closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'figure-lightbox-close';
  closeBtn.setAttribute('aria-label', 'Close');
  closeBtn.textContent = '×';

  var img = document.createElement('img');

  var caption = document.createElement('div');
  caption.className = 'figure-lightbox-caption';

  var full = document.createElement('a');
  full.className = 'figure-lightbox-full';
  full.target = '_blank';
  full.rel = 'noopener';
  full.textContent = 'Open full size in a new tab';

  dialog.appendChild(closeBtn);
  dialog.appendChild(img);
  dialog.appendChild(caption);
  dialog.appendChild(full);
  document.body.appendChild(dialog);

  closeBtn.addEventListener('click', function () { dialog.close(); });
  // A click on the backdrop targets the dialog itself.
  dialog.addEventListener('click', function (e) {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', function () { img.removeAttribute('src'); });

  document.addEventListener('click', function (e) {
    var link = e.target.closest('a.post-figure-link');
    if (!link) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (!/\.(jpe?g|png|gif|webp|avif|svg)([?#]|$)/i.test(link.getAttribute('href'))) return;
    e.preventDefault();

    var thumb = link.querySelector('img');
    img.src = link.href;
    img.alt = thumb ? thumb.alt : '';

    caption.textContent = '';
    var figcaption = link.closest('figure') && link.closest('figure').querySelector('figcaption');
    if (figcaption) {
      var copy = figcaption.cloneNode(true);
      while (copy.firstChild) caption.appendChild(copy.firstChild);
    }
    caption.hidden = !figcaption;

    full.href = link.href;
    dialog.showModal();
  });
})();
