import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip
} from "recharts";

const formatCurrency = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN")}`;

const RevenueChart = ({ revenue = {} }) => {
    const chartData = [
        {
            period: "Today",
            amount: Number(revenue.today || 0)
        },
        {
            period: "This Month",
            amount: Number(revenue.this_month || 0)
        }
    ];

    return (
        <div className="dashboard-panel revenue-panel">
            <div className="panel-heading">
                <div>
                    <h3>Revenue Overview</h3>
                    <p>Today's and this month's collected revenue</p>
                </div>
            </div>

            <div className="revenue-chart">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                        data={chartData}
                        margin={{ top: 15, right: 15, left: 5, bottom: 5 }}
                    >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="period" axisLine={false} tickLine={false} />
                        <YAxis
                            axisLine={false}
                            tickLine={false}
                            tickFormatter={(value) =>
                                value >= 1000
                                    ? `₹${(value / 1000).toFixed(0)}k`
                                    : `₹${value}`
                            }
                        />
                        <Tooltip
                            formatter={(value) => [formatCurrency(value), "Revenue"]}
                        />
                        <Bar
                            dataKey="amount"
                            name="Revenue"
                            fill="#3978f6"
                            radius={[7, 7, 0, 0]}
                            barSize={55}
                        />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};

export default RevenueChart;