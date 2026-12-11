
const StatCard = ({ title, value, icon: Icon, color }) => {
    return (
        <div className="dashboard-stat-card">
            <div className={`stat-icon ${color}`}>
                <Icon size={22} />
            </div>
            <div className="stat-info">
                <p>{title}</p>
                <h3>{value}</h3>
            </div>
        </div>
    );
};

export default StatCard;
