'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

export default function WebCMSDashboard() {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient) return null;

  const sections = [
    {
      title: 'Reviews Management',
      description: 'Manage customer testimonials and reviews',
      icon: '⭐',
      href: '/dashboard/cms/web-cms/reviews',
      color: 'bg-blue-50 dark:bg-blue-900/20',
    },
    {
      title: 'FAQs Management',
      description: 'Manage frequently asked questions',
      icon: '❓',
      href: '/dashboard/cms/web-cms/faqs',
      color: 'bg-purple-50 dark:bg-purple-900/20',
    },
    {
      title: 'Blogs Management',
      description: 'Manage blog posts and articles',
      icon: '📝',
      href: '/dashboard/cms/web-cms/blogs',
      color: 'bg-green-50 dark:bg-green-900/20',
    },
    {
      title: 'About Us Management',
      description: 'Manage about us page content',
      icon: '🏢',
      href: '/dashboard/cms/web-cms/about-us',
      color: 'bg-yellow-50 dark:bg-yellow-900/20',
    },
    {
      title: 'Founder Information',
      description: 'Manage founder profile and details',
      icon: '👤',
      href: '/dashboard/cms/web-cms/founder',
      color: 'bg-red-50 dark:bg-red-900/20',
    },
    {
      title: 'Features Management',
      description: 'Manage product features showcase',
      icon: '✨',
      href: '/dashboard/cms/web-cms/features',
      color: 'bg-indigo-50 dark:bg-indigo-900/20',
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
            Web CMS Management
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Manage all public website content including reviews, FAQs, blogs, about us, founder info, and features.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sections.map((section, index) => (
            <Link key={index} href={section.href}>
              <div
                className={`${section.color} rounded-lg shadow-md p-6 cursor-pointer hover:shadow-lg transition-all duration-300 transform hover:scale-105`}
              >
                <div className="text-4xl mb-4">{section.icon}</div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  {section.title}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
                  {section.description}
                </p>
                <div className="text-blue-600 dark:text-blue-400 text-sm font-medium">
                  Manage →
                </div>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-12 bg-white dark:bg-gray-800 rounded-lg shadow-md p-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Quick Tips
          </h2>
          <ul className="space-y-3 text-gray-700 dark:text-gray-300">
            <li className="flex items-start">
              <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-blue-500 text-white text-sm font-bold mr-3 mt-0.5">
                1
              </span>
              <span>All content is automatically displayed on the public website immediately after publishing</span>
            </li>
            <li className="flex items-start">
              <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-blue-500 text-white text-sm font-bold mr-3 mt-0.5">
                2
              </span>
              <span>Use the active/inactive toggle to show or hide content without deleting it</span>
            </li>
            <li className="flex items-start">
              <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-blue-500 text-white text-sm font-bold mr-3 mt-0.5">
                3
              </span>
              <span>Display order determines the sequence on the website (lower numbers appear first)</span>
            </li>
            <li className="flex items-start">
              <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-blue-500 text-white text-sm font-bold mr-3 mt-0.5">
                4
              </span>
              <span>For blogs, use slugs for clean URLs and mark one as featured for homepage</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
