import type { MetricCardProps } from "../../types/monitoring";

// Reusable card for displaying one monitoring metric.
const MetricCard = ({ title, value, description }: MetricCardProps) => (
  <article className="metric-card">
    <p className="metric-title">{title}</p>
    <p className="metric-value">{value}</p>
    <p className="metric-description">{description}</p>
  </article>
);

export default MetricCard;
