// components/EmailCategoriesDisplay.tsx
"use client";
import React, { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Mail,
  AlertCircle,
  Briefcase,
  User,
  Tag,
  Newspaper,
  Users,
} from "lucide-react";

type EmailSummary = {
  id: string;
  subject: string;
  from: string;
  snippet: string;
  summary: string;
  date?: string;
};

type Category = {
  name: string;
  count: number;
  emails: EmailSummary[];
  category_summary: string;
  key_actions: string[];
  total_in_category: number;
};

type EmailCategoriesData = {
  categories: Category[];
  total_count: number;
  urgent_count: number;
};

interface EmailCategoriesDisplayProps {
  data: EmailCategoriesData;
}

const EmailCategoriesDisplay: React.FC<EmailCategoriesDisplayProps> = ({
  data,
}) => {
  const [expandedCategories, setExpandedCategories] = useState<
    Record<string, boolean>
  >({});

  const toggleCategory = (categoryName: string) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [categoryName]: !prev[categoryName],
    }));
  };

  const getCategoryIcon = (categoryName: string) => {
    const icons: Record<string, React.ReactNode> = {
      Urgent: <AlertCircle className="w-5 h-5 text-red-500" />,
      Work: <Briefcase className="w-5 h-5 text-blue-500" />,
      Personal: <User className="w-5 h-5 text-green-500" />,
      Promotions: <Tag className="w-5 h-5 text-purple-500" />,
      Newsletter: <Newspaper className="w-5 h-5 text-orange-500" />,
      Social: <Users className="w-5 h-5 text-pink-500" />,
      Other: <Mail className="w-5 h-5 text-gray-500" />,
    };
    return icons[categoryName] || <Mail className="w-5 h-5 text-gray-500" />;
  };

  const getCategoryColor = (categoryName: string) => {
    const colors: Record<string, string> = {
      Urgent: "border-red-200 bg-red-50",
      Work: "border-blue-200 bg-blue-50",
      Personal: "border-green-200 bg-green-50",
      Promotions: "border-purple-200 bg-purple-50",
      Newsletter: "border-orange-200 bg-orange-50",
      Social: "border-pink-200 bg-pink-50",
      Other: "border-gray-200 bg-gray-50",
    };
    return colors[categoryName] || "border-gray-200 bg-gray-50";
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "";
    try {
      const date = new Date(dateStr);
      const now = new Date();
      const diffTime = Math.abs(now.getTime() - date.getTime());
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays === 0) return "Today";
      if (diffDays === 1) return "Yesterday";
      if (diffDays < 7) return `${diffDays}d ago`;
      return date.toLocaleDateString();
    } catch {
      return "";
    }
  };

  if (!data || !data.categories) {
    return (
      <div className="text-gray-500 p-4">No categorized emails to display</div>
    );
  }

  return (
    <div className="space-y-4 p-4 bg-gradient-to-br from-gray-50 to-white rounded-lg">
      {/* Header */}
      <div className="border-b-2 border-gray-200 pb-4">
        <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <Mail className="w-6 h-6 text-blue-600" />
          Email Categories
        </h3>
        <div className="flex gap-4 mt-2 text-sm">
          <span className="text-gray-600">
            Total: <strong className="text-blue-600">{data.total_count}</strong>{" "}
            emails
          </span>
          {data.urgent_count > 0 && (
            <span className="flex items-center gap-1 text-red-600 font-medium">
              <AlertCircle className="w-4 h-4" />
              Urgent: <strong>{data.urgent_count}</strong>
            </span>
          )}
        </div>
      </div>

      {/* Categories */}
      <div className="space-y-3">
        {data.categories.map((category) => (
          <div
            key={category.name}
            className={`border-2 rounded-lg overflow-hidden transition-all hover:shadow-md ${getCategoryColor(
              category.name
            )}`}
          >
            {/* Category Header */}
            <button
              onClick={() => toggleCategory(category.name)}
              className="w-full px-4 py-3 flex items-center justify-between hover:bg-opacity-80 transition-colors"
            >
              <div className="flex items-center gap-3">
                {getCategoryIcon(category.name)}
                <div className="text-left">
                  <h4 className="font-semibold text-gray-800 text-base">
                    {category.name}
                  </h4>
                  <p className="text-sm text-gray-600">
                    {category.count} email{category.count !== 1 ? "s" : ""}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500 hidden sm:inline">
                  {expandedCategories[category.name] ? "Collapse" : "Expand"}
                </span>
                {expandedCategories[category.name] ? (
                  <ChevronUp className="w-5 h-5 text-gray-500" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-gray-500" />
                )}
              </div>
            </button>

            {/* Expanded Content */}
            {expandedCategories[category.name] && (
              <div className="px-4 pb-4 pt-2 bg-white border-t-2">
                {/* Category Summary */}
                <div className="mb-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <p className="text-sm text-gray-700 leading-relaxed">
                    {category.category_summary}
                  </p>
                </div>

                {/* Key Actions */}
                {category.key_actions && category.key_actions.length > 0 && (
                  <div className="mb-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <h5 className="text-sm font-semibold text-gray-800 mb-2 flex items-center gap-1">
                      <span>✓</span> Key Actions:
                    </h5>
                    <ul className="space-y-1.5">
                      {category.key_actions.map((action, idx) => (
                        <li
                          key={idx}
                          className="text-sm text-gray-700 flex items-start"
                        >
                          <span className="text-blue-500 mr-2 font-bold">
                            •
                          </span>
                          <span className="flex-1">{action}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Top Emails */}
                {category.emails && category.emails.length > 0 && (
                  <div>
                    <h5 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-1">
                      <Mail className="w-4 h-4" /> Recent Emails:
                    </h5>
                    <div className="space-y-2">
                      {category.emails.map((email) => (
                        <div
                          key={email.id}
                          className="p-3 bg-white rounded-lg border border-gray-200 hover:border-blue-300 hover:shadow-sm transition-all cursor-pointer"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-gray-800 text-sm mb-1 line-clamp-1">
                                {email.subject || "(No subject)"}
                              </p>
                              <p className="text-xs text-gray-500 mb-2">
                                From:{" "}
                                <span className="font-medium">
                                  {email.from}
                                </span>
                              </p>
                              {email.summary && (
                                <p className="text-xs text-gray-600 leading-relaxed line-clamp-2 bg-gray-50 p-2 rounded">
                                  {email.summary}
                                </p>
                              )}
                            </div>
                            {email.date && (
                              <span className="text-xs text-gray-400 whitespace-nowrap ml-2">
                                {formatDate(email.date)}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                    {category.total_in_category > category.emails.length && (
                      <p className="text-xs text-gray-500 mt-3 text-center italic">
                        + {category.total_in_category - category.emails.length}{" "}
                        more email
                        {category.total_in_category - category.emails.length !==
                        1
                          ? "s"
                          : ""}{" "}
                        in this category
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Footer */}
      {data.categories.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <Mail className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p>No emails to categorize</p>
        </div>
      )}
    </div>
  );
};

export default EmailCategoriesDisplay;
