import { useState } from 'react';
import { ChevronDown, Clock3, Info } from 'lucide-react';

const PERIOD_COLORS = ['#687dbd', '#8b79b7', '#68a08e', '#d2a35f'];

function groupActivities(activities) {
  const groups = new Map();
  activities.forEach((activity) => {
    const key = activity.period ?? 'all';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(activity);
  });
  return [...groups.entries()].map(([period, items]) => ({ period, items }));
}

export default function TeachingTimeEstimate({ estimate, plannedMinutes, periods = 1, minutesPerPeriod = 45 }) {
  const activities = estimate?.activities || [];
  const planned = estimate?.plannedMinutes ?? plannedMinutes;
  const estimated = estimate?.totalEstimatedMinutes ?? 0;
  const difference = Math.abs(estimate?.diffMinutes ?? estimated - planned);
  const status = estimate?.status;
  const groups = groupActivities(activities);
  const [openPeriods, setOpenPeriods] = useState(() => new Set([1]));

  if (!activities.length) {
    return (
      <section className="review-data-card time-estimate-card" aria-labelledby="time-estimate-title">
        <div className="review-data-heading">
          <span className="review-data-icon"><Clock3 size={16} /></span>
          <h2 id="time-estimate-title">Dự đoán thời gian giảng dạy</h2>
        </div>
        <p className="review-data-empty">Chưa đủ dữ liệu để dự đoán thời gian</p>
        <small className="estimate-disclaimer">Dự đoán mang tính tham khảo</small>
      </section>
    );
  }

  const statusText = status === 'over'
    ? `Vượt ${difference} phút`
    : status === 'under'
      ? `Còn dư ${difference} phút`
      : 'Vừa đủ';

  return (
    <section className="review-data-card time-estimate-card" aria-labelledby="time-estimate-title">
      <div className="review-data-heading">
        <span className="review-data-icon"><Clock3 size={16} /></span>
        <h2 id="time-estimate-title">Dự đoán thời gian giảng dạy</h2>
      </div>

      <div className="estimate-summary">
        <span className="estimate-total">
          <strong>{estimated}</strong> / {planned} phút dự kiến
        </span>
        <span className={`estimate-status ${status || 'ok'}`}>{statusText}</span>
      </div>

      <div className="estimate-periods">
        {groups.map(({ period, items }, groupIndex) => {
          const groupMinutes = items.reduce((sum, activity) => sum + activity.minutes, 0);
          const isOpen = period === 'all' || !Number.isFinite(period) || openPeriods.has(period);
          return (
            <div className="estimate-period" key={period}>
              {period !== 'all' && (
                periods > 1 ? (
                  <button
                    type="button"
                    className="estimate-period-toggle"
                    aria-expanded={isOpen}
                    onClick={() => {
                      setOpenPeriods((current) => {
                        const next = new Set(current);
                        if (next.has(period)) next.delete(period);
                        else next.add(period);
                        return next;
                      });
                    }}
                  >
                    <span><ChevronDown size={14} /> Tiết {period}</span>
                    <strong>{groupMinutes} phút</strong>
                  </button>
                ) : (
                  <h3>Tiết {period}</h3>
                )
              )}
              <div
                className="estimate-segment-bar"
                role="img"
                aria-label={items.map((item) => `${item.name}: ${item.minutes} phút`).join(', ')}
              >
                {items.map((activity, index) => (
                  <span
                    className="estimate-segment"
                    key={activity.id}
                    style={{
                      width: `${(activity.minutes / groupMinutes) * 100}%`,
                      backgroundColor: PERIOD_COLORS[groupIndex % PERIOD_COLORS.length],
                      opacity: 0.62 + (index % 3) * 0.16,
                    }}
                    title={`${activity.name} – ${activity.minutes} phút`}
                    aria-label={`${activity.name} – ${activity.minutes} phút`}
                  />
                ))}
              </div>
              {isOpen && (
                <ul className="estimate-activity-list">
                  {items.map((activity) => (
                    <li key={activity.id}>
                      <span>
                        <strong>{activity.name}</strong>
                        {activity.description && <> – {activity.description}</>}
                      </span>
                      <b>{activity.minutes} phút</b>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>

      {estimate.note && <p className="estimate-note"><Info size={13} />{estimate.note}</p>}
      <small className="estimate-disclaimer">Dự đoán mang tính tham khảo</small>
    </section>
  );
}
