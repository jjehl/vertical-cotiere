// Archive titles can give the first day of a trip or just its month.
function titleDate(title = '') {
  const iso = /^(\d{4}-(?:0[1-9]|1[0-2]))(?=$|[ -])(?:[ -]+(?:du\s+)?(\d{1,2})(?=\b|et\d))?/i.exec(title);
  if (iso) return iso[2] ? validDay(iso[1], iso[2]) : iso[1];

  const french = /\b(?:du|le)\s+(\d{1,2})(?:er)?(?:\s*(?:\/|au|et)\s*\d{1,2})?\s+(\p{L}+)\s+(\d{4})\b/iu.exec(title);
  if (!french) return null;
  const months = 'janvier février mars avril mai juin juillet août septembre octobre novembre décembre'.split(' ');
  const month = months.indexOf(french[2].toLowerCase()) + 1;
  return month ? validDay(french[3] + '-' + String(month).padStart(2, '0'), french[1]) : null;
}

function validDay(month, day) {
  const value = month + '-' + day.padStart(2, '0');
  const parsed = new Date(value + 'T12:00:00Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().startsWith(value) ? value : null;
}

let parentTitles;
function archiveParentDate(slug) {
  if (!slug) return null;
  if (!parentTitles) {
    const albums = require('../../content/gallery.json');
    const titles = new Map(albums.map(album => [album.sourceId, album.title]));
    parentTitles = new Map(albums.filter(album => album.parentId).map(album => [album.slug, titles.get(album.parentId)]));
  }
  return titleDate(parentTitles.get(slug));
}

function publicationActivityDate(row, meeting) {
  if (meeting) return meeting.startDate;
  if (row.activityDay) return row.activityDay;
  const fromTitle = titleDate(row.title);
  if (fromTitle) return fromTitle;
  if (row.legacyType === 'album') return row.date?.slice(0, 10) || archiveParentDate(row.legacySlug);
  if (row.legacyType === 'article') {
    // Some reports give the date of the outing only in the original article text.
    const reportDays = require('../../content/archive-activity-days.json');
    return Object.hasOwn(reportDays, row.legacySlug) ? reportDays[row.legacySlug] : titleDate(row.legacySlug);
  }
  return null;
}

function recentActivitiesFirst(a, b) {
  return (b.activityDate || '').localeCompare(a.activityDate || '')
    || (b.meeting?.start || '').localeCompare(a.meeting?.start || '')
    || a.title.localeCompare(b.title, 'fr')
    || a.slug.localeCompare(b.slug);
}

module.exports = {publicationActivityDate, recentActivitiesFirst};
