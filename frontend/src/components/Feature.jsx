export default function Feature({ icon, title, text, onClick }) {
  return (
    <button className="feature-card" onClick={onClick}>
      <span className="feature-icon" aria-hidden="true">
        {icon}
      </span>
      <h3>{title}</h3>
      <p>{text}</p>
      <span className="feature-arrow">Explore →</span>
    </button>
  );
}
