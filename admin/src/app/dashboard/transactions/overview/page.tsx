"use client";

import React, { useState, useEffect } from "react";
import axios from "axios";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";

interface TransactionStats {
  totalTransactions: number;
  totalCompleted: number;
  totalPending: number;
  totalFailed: number;
  totalCancelled: number;
  totalAmount: number;
  completedAmount: number;
}

const StatCard = ({
  title,
  value,
  subtext,
  color = "blue",
}: {
  title: string;
  value: string | number;
  subtext?: string;
  color?: string;
}) => {
  const colorClasses = {
    blue: "bg-blue-50 border-blue-200 text-blue-800",
    green: "bg-green-50 border-green-200 text-green-800",
    yellow: "bg-yellow-50 border-yellow-200 text-yellow-800",
    red: "bg-red-50 border-red-200 text-red-800",
    purple: "bg-purple-50 border-purple-200 text-purple-800",
  };

  return (
    <div className={`border-2 rounded-lg p-6 ${colorClasses[color as keyof typeof colorClasses] || colorClasses.blue}`}>
      <p className="text-sm font-medium mb-2">{title}</p>
      <p className="text-3xl font-bold mb-1">{value}</p>
      {subtext && <p className="text-xs opacity-75">{subtext}</p>}
    </div>
  );
};

const OverviewPage = () => {
  const [stats, setStats] = useState<TransactionStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await axios.get(
          `${process.env.NEXT_PUBLIC_API_URL || ""}/api/admin/transactions/dashboard/stats`
        );
        setStats(response.data?.data?.overview);
      } catch (err: any) {
        setError(err?.response?.data?.message || "Failed to fetch statistics");
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) return <Loader />;

  return (
    <AuthGuard>
      <Wrapper>
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Transaction Overview</h1>
          <p className="text-gray-600">Real-time summary of all payment transactions</p>
        </div>

        {error && (
          <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4 mb-6 text-red-800">
            {error}
          </div>
        )}

        {stats && (
          <>
            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <StatCard
                title="Total Transactions"
                value={stats.totalTransactions}
                color="blue"
              />
              <StatCard
                title="Completed"
                value={stats.totalCompleted}
                subtext={`₹${(stats.completedAmount || 0).toLocaleString("en-IN")}`}
                color="green"
              />
              <StatCard
                title="Pending"
                value={stats.totalPending}
                color="yellow"
              />
              <StatCard
                title="Failed/Cancelled"
                value={stats.totalFailed + stats.totalCancelled}
                color="red"
              />
            </div>

            {/* Amount Summary */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              <div className="bg-white border-2 border-gray-200 rounded-lg p-6">
                <h2 className="text-xl font-bold mb-4">Amount Summary</h2>
                <div className="space-y-3">
                  <div className="flex justify-between items-center pb-2 border-b">
                    <span className="text-gray-600">Total Amount</span>
                    <span className="font-bold text-lg">
                      ₹{(stats.totalAmount || 0).toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b">
                    <span className="text-gray-600">Completed Amount</span>
                    <span className="font-bold text-lg text-green-600">
                      ₹{(stats.completedAmount || 0).toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Pending Amount</span>
                    <span className="font-bold text-lg text-yellow-600">
                      ₹{((stats.totalAmount || 0) - (stats.completedAmount || 0)).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>

              {/* Transaction Status Breakdown */}
              <div className="bg-white border-2 border-gray-200 rounded-lg p-6">
                <h2 className="text-xl font-bold mb-4">Status Breakdown</h2>
                <div className="space-y-3">
                  <div className="flex justify-between items-center pb-2 border-b">
                    <span className="text-green-600 font-medium">✓ Completed</span>
                    <span className="font-bold">{stats.totalCompleted}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b">
                    <span className="text-yellow-600 font-medium">⏳ Pending</span>
                    <span className="font-bold">{stats.totalPending}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b">
                    <span className="text-red-600 font-medium">✗ Failed</span>
                    <span className="font-bold">{stats.totalFailed}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-red-600 font-medium">✗ Cancelled</span>
                    <span className="font-bold">{stats.totalCancelled}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Success Rate */}
            <div className="bg-white border-2 border-gray-200 rounded-lg p-6">
              <h2 className="text-xl font-bold mb-4">Performance Metrics</h2>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-gray-600">Success Rate</span>
                    <span className="font-bold">
                      {stats.totalTransactions > 0
                        ? (
                            ((stats.totalCompleted / stats.totalTransactions) * 100).toFixed(2)
                          )
                        : "0"}
                      %
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-green-500 h-2 rounded-full"
                      style={{
                        width: `${
                          stats.totalTransactions > 0
                            ? (stats.totalCompleted / stats.totalTransactions) * 100
                            : 0
                        }%`,
                      }}
                    ></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-gray-600">Pending Rate</span>
                    <span className="font-bold">
                      {stats.totalTransactions > 0
                        ? ((stats.totalPending / stats.totalTransactions) * 100).toFixed(2)
                        : "0"}
                      %
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-yellow-500 h-2 rounded-full"
                      style={{
                        width: `${
                          stats.totalTransactions > 0
                            ? (stats.totalPending / stats.totalTransactions) * 100
                            : 0
                        }%`,
                      }}
                    ></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-gray-600">Failure Rate</span>
                    <span className="font-bold">
                      {stats.totalTransactions > 0
                        ? (
                            (((stats.totalFailed + stats.totalCancelled) /
                              stats.totalTransactions) *
                              100).toFixed(2)
                          )
                        : "0"}
                      %
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-red-500 h-2 rounded-full"
                      style={{
                        width: `${
                          stats.totalTransactions > 0
                            ? (((stats.totalFailed + stats.totalCancelled) /
                                stats.totalTransactions) *
                                100)
                            : 0
                        }%`,
                      }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </Wrapper>
    </AuthGuard>
  );
};

export default OverviewPage;
