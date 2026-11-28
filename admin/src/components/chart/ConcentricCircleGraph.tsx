import React from "react";
import { Doughnut } from "react-chartjs-2";
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  Title,
  ChartOptions,
  ChartData,
} from "chart.js";

ChartJS.register(ArcElement, Tooltip, Legend, Title);

const ConcentricCircleGraph = () => {
  const innerRing = [40, 20, 30];
  const outerRing = [60, 30, 40];
  const labels = ["Blue", "Red", "Orange"];
  const colors = [
    "rgba(0, 123, 255, 1)", // Blue
    "rgba(255, 0, 0, 1)", // Red
    "rgba(255, 165, 0, 1)", // Orange
  ];
  const lightColors = [
    "#66B2FF", // Light Blue
    "#FF6666", // Light Red
    "#FFB84D", // Light Orange
  ];

  const data: ChartData<"doughnut"> = {
    labels,
    datasets: [
      {
        data: innerRing,
        backgroundColor: colors,
        borderWidth: 0,
      },
      {
        data: outerRing,
        backgroundColor: lightColors,
        borderWidth: 0,
      },
    ],
  };

  const options: ChartOptions<"doughnut"> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      tooltip: { enabled: true },
      legend: { display: false },
      title: { display: false },
    },
    elements: {
      arc: {
        borderWidth: 0,
      },
    },
  };

  // Total of first ring for center label
  const total = innerRing.reduce((acc, val) => acc + val, 0);

  return (
    <div className="w-full mt-5">
      <div className="relative aspect-square">
        {/* Doughnut Chart */}
        <Doughnut data={data} options={options} />

        {/* Center text overlay */}
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center">
          <p className="text-sm text-iconBlack">Total</p>
          <p className="text-2xl font-extrabold text-iconBlack">{total}</p>
        </div>
      </div>
    </div>
  );
};

export default ConcentricCircleGraph;
