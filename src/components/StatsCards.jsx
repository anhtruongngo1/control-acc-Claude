import { HandCoins, Hourglass, Users, Wallet } from 'lucide-react';
import { formatMoney } from '../utils/format';

export default function StatsCards({ stats }) {
  const items = [
    { label: 'Tổng acc', value: stats.count, sub: `${stats.active} đang hoạt động`, icon: Users, tone: 'violet' },
    { label: 'Doanh thu', value: formatMoney(stats.revenue), sub: `${stats.cancelled} acc đã huỷ gói`, icon: Wallet, tone: 'blue' },
    { label: 'Hoa hồng', value: formatMoney(stats.commission), sub: `Đã trả ${formatMoney(stats.paid)}`, icon: HandCoins, tone: 'green' },
    { label: 'Hoa hồng chưa trả', value: formatMoney(stats.unpaid), sub: `${stats.unpaidCount} acc chưa trả`, icon: Hourglass, tone: 'orange' },
  ];

  return (
    <section className="stats">
      {items.map(({ label, value, sub, icon: Icon, tone }) => (
        <div key={label} className={`stat tone-${tone}`}>
          <span className="stat__icon">
            <Icon size={22} />
          </span>
          <div className="stat__body">
            <div className="stat__label">{label}</div>
            <div className="stat__value">{value}</div>
            <div className="stat__sub">{sub}</div>
          </div>
        </div>
      ))}
    </section>
  );
}
