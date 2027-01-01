// Muhurtham Calendar - 2027 dates copied from the printed Tamil daily-sheet
// calendar. Which days are muhurtham days comes from appState.muhurthamDates
// (editable in Settings); this file only seeds that list and draws the months.

const MUHURTHAM_YEAR = 2027;

// Per month: valarpirai (circled on the print), other muhurtham days, kari naal.
const MUHURTHAM_2027 = [
    { valarpirai: [10, 11, 14, 20], other: [4, 28, 29], kari: [15, 16, 17, 25, 31] },
    { valarpirai: [8, 10, 11, 12, 18], other: [1, 5, 25, 26], kari: [27, 28] },
    { valarpirai: [10, 11, 12, 14, 15, 17, 18], other: [4, 7, 24, 25], kari: [1, 20, 29] },
    { valarpirai: [8, 11, 12, 18], other: [1, 4, 23, 25, 26], kari: [2, 19, 28] },
    { valarpirai: [9, 12, 16, 17, 19], other: [3, 23, 26, 27], kari: [21, 30, 31] },
    { valarpirai: [7, 10, 13, 14, 17], other: [23, 24, 25], kari: [16, 21] },
    { valarpirai: [5, 7, 8, 9, 14, 16], other: [25, 30], kari: [18, 26] },
    { valarpirai: [4, 6, 8, 11, 13, 15, 16], other: [1, 20, 22, 23, 27, 29], kari: [5, 19, 26] },
    { valarpirai: [3, 5, 12, 13], other: [17, 19, 22, 26, 29], kari: [14] },
    { valarpirai: [1, 4, 10, 11, 14], other: [20, 22, 27, 28], kari: [3, 16, 23] },
    { valarpirai: [1, 5, 8, 10, 11, 12], other: [15, 18, 25], kari: [6, 17, 26] },
    { valarpirai: [2, 5, 8, 9, 10], other: [16, 23], kari: [3, 22, 25, 27] }
];

// Gregorian date on which each Tamil month starts.
const TAMIL_MONTH_STARTS = [
    ['2026-12-16', 'மார்கழி'], ['2027-01-15', 'தை'], ['2027-02-13', 'மாசி'],
    ['2027-03-15', 'பங்குனி'], ['2027-04-14', 'சித்திரை'], ['2027-05-15', 'வைகாசி'],
    ['2027-06-16', 'ஆனி'], ['2027-07-17', 'ஆடி'], ['2027-08-18', 'ஆவணி'],
    ['2027-09-18', 'புரட்டாசி'], ['2027-10-18', 'ஐப்பசி'], ['2027-11-17', 'கார்த்திகை'],
    ['2027-12-17', 'மார்கழி']
];

const CALENDAR_MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function muhurthamDateKey(monthIndex, day) {
    return `${MUHURTHAM_YEAR}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

// Runs once per dashboard: adds the 2027 dates and drops the placeholder
// "(sample)" dates the app used to ship with. The flag stops dates that an
// admin later removes from coming back.
function seedMuhurtham2027(state) {
    if (state.muhurtham2027Seeded) return;
    const dates = (state.muhurthamDates || []).filter(item =>
        !(/^mhd_[1-8]$/.test(item.id) && String(item.label || '').endsWith('(sample)'))
    );
    const existing = new Set(dates.map(item => item.date));
    MUHURTHAM_2027.forEach((month, monthIndex) => {
        [...month.valarpirai, ...month.other].forEach(day => {
            const date = muhurthamDateKey(monthIndex, day);
            if (existing.has(date)) return;
            const label = month.valarpirai.includes(day) ? 'வளர்பிறை முகூர்த்தம்' : 'சுபமுகூர்த்தம்';
            dates.push({ id: 'mhd_' + date, date, label });
        });
    });
    state.muhurthamDates = dates;
    state.muhurtham2027Seeded = true;
}

function getTamilDate(dateKey) {
    const start = [...TAMIL_MONTH_STARTS].reverse().find(([from]) => from <= dateKey);
    if (!start) return null;
    const day = Math.round((Date.parse(dateKey) - Date.parse(start[0])) / 86400000) + 1;
    return { day, month: start[1] };
}

let calendarMonthIndex = (() => {
    const today = new Date();
    return today.getFullYear() === MUHURTHAM_YEAR ? today.getMonth() : 0;
})();
let calendarSelectedDate = '';

function changeCalendarMonth(step) {
    setCalendarMonth(calendarMonthIndex + step);
}

function setCalendarMonth(monthIndex) {
    calendarMonthIndex = Math.min(11, Math.max(0, Number(monthIndex)));
    calendarSelectedDate = '';
    renderMuhurthamCalendar();
}

function selectCalendarDate(dateKey) {
    calendarSelectedDate = dateKey;
    renderMuhurthamCalendar();
}

function getCalendarEnquiries(dateKey) {
    return appState.events.filter(evt =>
        evt.eventDate === dateKey && getStageIndex(evt.status) < getStageIndex('advance-paid')
    );
}

function renderMuhurthamCalendar() {
    const container = document.getElementById('muhurtham-calendar');
    if (!container) return;

    const month = calendarMonthIndex;
    const muhurthamSet = new Set((appState.muhurthamDates || []).map(item => item.date));
    const data = MUHURTHAM_2027[month];
    const firstWeekday = new Date(MUHURTHAM_YEAR, month, 1).getDay();
    const dayCount = new Date(MUHURTHAM_YEAR, month + 1, 0).getDate();
    const muhurthamDays = [];
    let openDays = 0;

    const cells = Array.from({ length: firstWeekday }, () => '<span class="cal-blank"></span>');
    for (let day = 1; day <= dayCount; day += 1) {
        const key = muhurthamDateKey(month, day);
        const isMuhurtham = muhurthamSet.has(key);
        const isValarpirai = isMuhurtham && data.valarpirai.includes(day);
        const booked = getLeadsForBowlDate(key).length;
        const enquiries = getCalendarEnquiries(key).length;
        const tamil = getTamilDate(key);
        if (isMuhurtham) {
            muhurthamDays.push({ day, isValarpirai });
            if (!booked) openDays += 1;
        }
        const classes = ['cal-day',
            (firstWeekday + day - 1) % 7 === 0 ? 'cal-sunday' : '',
            isMuhurtham ? 'cal-muhurtham' : '',
            isValarpirai ? 'cal-valarpirai' : '',
            key === calendarSelectedDate ? 'cal-selected' : ''
        ].filter(Boolean).join(' ');
        cells.push(`
            <button type="button" class="${classes}" onclick="selectCalendarDate('${key}')" aria-label="${day} ${CALENDAR_MONTH_NAMES[month]}${isMuhurtham ? ', muhurtham' : ''}">
                ${data.kari.includes(day) ? '<span class="cal-kari">கரி</span>' : ''}
                <span class="cal-number">${day}</span>
                <span class="cal-tamil">${tamil.day === 1 ? tamil.month + ' ' : ''}${tamil.day}</span>
                <span class="cal-counts">
                    ${booked ? `<span class="cal-booked" title="Booked">${booked}</span>` : ''}
                    ${enquiries ? `<span class="cal-enquiry" title="Enquiries">${enquiries}</span>` : ''}
                </span>
            </button>`);
    }

    let detail = '';
    if (calendarSelectedDate) {
        const rows = [...getLeadsForBowlDate(calendarSelectedDate), ...getCalendarEnquiries(calendarSelectedDate)].map(evt => `
            <li><strong>${escapeDocumentText(evt.clientName)}</strong> - ${escapeDocumentText(evt.serviceType)}
            <span class="text-muted">(${getStageIndex(evt.status) >= getStageIndex('advance-paid') ? 'Booked' : 'Enquiry'})</span></li>`).join('');
        detail = `
            <div class="cal-box">
                <h4>${formatDisplayDate(calendarSelectedDate)}</h4>
                ${rows ? `<ul>${rows}</ul>` : '<p>No bookings or enquiries for this date.</p>'}
            </div>`;
    }

    const dayList = muhurthamDays.map(item =>
        `<span class="cal-chip${item.isValarpirai ? ' cal-chip-valarpirai' : ''}">${item.day}</span>`
    ).join('');

    container.innerHTML = `
        <div class="cal-header">
            <button type="button" class="cal-nav" onclick="changeCalendarMonth(-1)" aria-label="Previous month" ${month === 0 ? 'disabled' : ''}><i class="fa-solid fa-chevron-left"></i></button>
            <select class="cal-month" aria-label="Month" onchange="setCalendarMonth(this.value)">
                ${CALENDAR_MONTH_NAMES.map((name, i) => `<option value="${i}"${i === month ? ' selected' : ''}>${name} ${MUHURTHAM_YEAR}</option>`).join('')}
            </select>
            <button type="button" class="cal-nav" onclick="changeCalendarMonth(1)" aria-label="Next month" ${month === 11 ? 'disabled' : ''}><i class="fa-solid fa-chevron-right"></i></button>
        </div>
        <p class="cal-summary">முகூர்த்தம் <strong>${muhurthamDays.length}</strong> &middot; Booked <strong>${muhurthamDays.length - openDays}</strong> &middot; காலி <strong>${openDays}</strong></p>
        <div class="cal-grid">
            ${['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'].map((name, i) => `<span class="cal-weekday${i === 0 ? ' cal-sunday' : ''}">${['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][i]}<small>${name}</small></span>`).join('')}
            ${cells.join('')}
        </div>
        <p class="cal-legend"><span class="cal-booked">1</span> Booked <span class="cal-enquiry">1</span> Enquiry</p>
        ${detail}
        <div class="cal-box">
            <h4>சுபமுகூர்த்த நாட்கள்</h4>
            <div class="cal-chips">${dayList || '-'}</div>
            <p class="text-muted">வளர்பிறை முகூர்த்த நாட்கள் வட்டமிட்டு காண்பிக்கப்பட்டுள்ளது.</p>
            <h4>கரி நாட்கள்</h4>
            <p>${data.kari.join(', ')}</p>
        </div>`;
}
