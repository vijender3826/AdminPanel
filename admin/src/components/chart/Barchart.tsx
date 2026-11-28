// components/BarChart.tsx
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ChartOptions,
} from "chart.js";

// Register the necessary Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
);

const BarChart = () => {
  const data = {
    labels: [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sept",
      "Oct",
      "Nov",
      "Dec",
    ],
    datasets: [
      {
        label: "Website Traffic",
        data: [12, 19, 10, 15, 22, 18, 25, 30, 28, 35, 40, 50],
        backgroundColor: [
          "#6fa9ff", // Lighter blue
          "#f19494", // Lighter red
          "#f8c06f", // Lighter orange
          "#bb74c9", // Lighter purple
          "#66e5a6", // Lighter green
          "#7db6e7", // Lighter blue
          "#f8a24e", // Lighter orange
          "#7bd8d4", // Lighter turquoise
          "#c79bde", // Lighter purple
          "#7a828d", // Lighter gray
          "#7ed8a3", // Lighter teal
          "#f4e177", // Lighter yellow
        ],
      },
    ],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: {
        position: "top" as const,
      },
      tooltip: {
        callbacks: {},
      },
    },
    scales: {
      x: {
        type: "category" as const,
        beginAtZero: true,
        title: {
          display: true,
          text: "Months",
          font: {
            size: 14, // Font size for the label
            weight: "bold", // Font weight for the label
          },
        },
        barThickness: 40, // Adjust the thickness to make the bars closer
        categoryPercentage: 1, // Full width for each category
        barPercentage: 0.8, // Reduce the space between bars
        grid: {
          display: false, // Disable grid lines on the X-axis
        },
      },
      y: {
        type: "linear" as const, // Explicitly type this as 'linear'
        beginAtZero: true,
        title: {
          display: true,
          text: "Traffic (Visitors)", // Label for Y-axis
          font: {
            size: 14, // Font size for the label
            weight: "bold", // Font weight for the label
          },
        },
        grid: {
          display: false, // Disable grid lines on the Y-axis
        },
      },
    },
  };

  return (
    <Bar data={data} options={options as ChartOptions<"bar">} height={400} />
  );
};

export default BarChart;
