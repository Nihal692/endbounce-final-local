import React, { useState } from "react";
import {
  FiCheck,
  FiArrowRight,
  FiChevronDown,
  FiChevronUp,
} from "react-icons/fi";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, PhoneCall } from "lucide-react";
// Small animation helpers
const listVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 6 },
  visible: { opacity: 1, y: 0 },
};

const PricingPlans = () => {
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [promoCode, setPromoCode] = useState("");
  const [expandedTier, setExpandedTier] = useState(null);
  const [isHovering, setIsHovering] = useState(null);

  const pricingPlans = [
    {
      title: "10K Credits",
      price: 40,
      annualTotal: 480,
      credits: 10000,
      rate: 0.0036,
      features: [
        "10,000 email verifications",
        "$0.0036 per validation",
        "Email Finder Included",
        "Team Management",
      ],
      popular: false,
    },
    {
      title: "25K Credits",
      price: 75,
      annualTotal: 900,
      credits: 25000,
      rate: 0.0027,
      features: [
        "25,000 email verifications",
        "$0.0027 per validation",
        "Email Finder Included",
        "Team Management",
      ],
      popular: true,
    },
    {
      title: "50K Credits",
      price: 135,
      annualTotal: 1620,
      credits: 50000,
      rate: 0.00243,
      features: [
        "50,000 email verifications",
        "$0.00243 per validation",
        "Email Finder Included",
        "Team Management",
      ],
      popular: false,
    },
    {
      title: "100K Credits",
      price: 200,
      annualTotal: 2400,
      credits: 100000,
      rate: 0.0018,
      features: [
        "100,000 email verifications",
        "$0.0018 per validation",
        "Email Finder Included",
        "Team Management",
      ],
      popular: false,
    },
  ];

  const largePlans = [
    {
      title: "250K Credits",
      price: 320,
      annualTotal: 3840,
      credits: 250000,
      rate: 0.00115,
      features: [
        "250,000 email verifications",
        "$0.00115 per validation",
        "Email Finder Included",
        "Team Management",
        "SDK Setup",
      ],
    },
    {
      title: "500K Credits",
      price: 450,
      annualTotal: 5400,
      credits: 500000,
      rate: 0.00081,
      features: [
        "500,000 email verifications",
        "$0.00081 per validation",
        "Email Finder Included",
        "Team Management",
        "SDK Setup",
      ],
    },
    {
      title: "1M Credits",
      price: 750,
      annualTotal: 9000,
      credits: 1000000,
      rate: 0.000675,
      features: [
        "1,000,000 email verifications",
        "$0.000675 per validation",
        "Email Finder Included",
        "Team Management",
        "SDK Setup",
      ],
    },
  ];

  const enterprisePlan = {
    title: "Enterprise",
    description: "Custom volume with best pricing",
    features: [
      "1M+ email verifications",
      "Custom pricing",
      "Priority support",
      "Flexible volume",
      "Best price guaranteed",
      "All features included",
    ],
  };

  const handleBuyNow = () => {
    alert(`Purchasing ${selectedPlan.credits.toLocaleString()} credits`);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 },
  };

  const cardHover = {
    scale: 1.03,
    y: -10,
    boxShadow: "0 30px 40px -5px rgba(100, 150, 200, 1)",
  };

  const buttonHover = {
    scale: 1.05,
    backgroundColor: "#7793e7ff",
  };

  const buttonTap = {
    scale: 0.98,
  };

  return (
    <div className="min-h-screen bg-white py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            Choose Your Plan
          </h1>
          <p className="text-lg text-gray-600 max-w-3xl mx-auto">
            Billed annually. Credits never expire and roll over month to month.
          </p>
        </motion.div>

        {/* Standard Plans */}
        <motion.div
          initial="hidden"
          animate="show"
          variants={containerVariants}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12"
        >
          {pricingPlans.map((plan, index) => (
            <motion.div
              key={index}
              variants={itemVariants}
              whileHover={cardHover}
              whileTap={{ scale: 0.98 }}
              className={`relative rounded-xl overflow-hidden border ${
                selectedPlan?.title === plan.title
                  ? "border-blue-500 shadow-lg"
                  : "border-gray-200"
              } bg-white`}
            >
              {plan.popular && (
                <div className="absolute top-0 right-0 bg-blue-600 text-white text-xs font-bold px-3 py-1 rounded-bl-lg">
                  POPULAR
                </div>
              )}

              <div className="p-6 h-full flex flex-col">
                <div className="mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">
                    {plan.title}
                  </h2>
                  <div className="mt-4">
                    <p className="text-3xl font-bold text-gray-900">
                      ${plan.price}
                      <span className="text-lg text-gray-500">/month</span>
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                      Billed annually (${plan.annualTotal})
                    </p>
                  </div>
                </div>

                <div className="border-t border-gray-200 pt-6 mb-6">
                  <ul className="space-y-3">
                    {plan.features.map((feature, i) => (
                      <motion.li
                        key={i}
                        whileHover={{ x: 5 }}
                        className="flex items-start"
                      >
                        <FiCheck className="text-blue-500 mt-1 mr-2 flex-shrink-0" />
                        <span className="text-gray-700">{feature}</span>
                      </motion.li>
                    ))}
                  </ul>
                </div>

                <div className="mt-auto">
                  <motion.button
                    whileHover={buttonHover}
                    whileTap={buttonTap}
                    onClick={() => setSelectedPlan(plan)}
                    className={`w-full py-3 rounded-lg font-medium transition-all ${
                      selectedPlan?.title === plan.title
                        ? "bg-blue-600 text-white shadow-md"
                        : "bg-gray-100 text-gray-800 hover:bg-gray-200"
                    }`}
                  >
                    {selectedPlan?.title === plan.title
                      ? "Selected"
                      : "Select Plan"}
                  </motion.button>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Large Volume Plans */}
        <motion.div
          initial="hidden"
          animate="show"
          variants={containerVariants}
          className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-12"
        >
          {largePlans.map((plan, index) => (
            <motion.div
              key={index}
              variants={itemVariants}
              whileHover={cardHover}
              whileTap={{ scale: 0.98 }}
              className={`relative rounded-xl overflow-hidden border ${
                selectedPlan?.title === plan.title
                  ? "border-blue-500 shadow-lg"
                  : "border-gray-200"
              } bg-white`}
            >
              <div className="p-6 h-full flex flex-col">
                <div className="mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">
                    {plan.title}
                  </h2>
                  <div className="mt-4">
                    <p className="text-3xl font-bold text-gray-900">
                      ${plan.price}
                      <span className="text-lg text-gray-500">/month</span>
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                      Billed annually (${plan.annualTotal})
                    </p>
                  </div>
                </div>

                <div className="border-t border-gray-200 pt-6 mb-6">
                  <ul className="space-y-3">
                    {plan.features.map((feature, i) => (
                      <motion.li
                        key={i}
                        whileHover={{ x: 5 }}
                        className="flex items-start"
                      >
                        <FiCheck className="text-blue-500 mt-1 mr-2 flex-shrink-0" />
                        <span className="text-gray-700">{feature}</span>
                      </motion.li>
                    ))}
                  </ul>
                </div>

                <div className="mt-auto">
                  <motion.button
                    whileHover={buttonHover}
                    whileTap={buttonTap}
                    onClick={() => setSelectedPlan(plan)}
                    className={`w-full py-3 rounded-lg font-medium transition-all ${
                      selectedPlan?.title === plan.title
                        ? "bg-blue-600 text-white shadow-md"
                        : "bg-gray-100 text-gray-800 hover:bg-gray-200"
                    }`}
                  >
                    {selectedPlan?.title === plan.title
                      ? "Selected"
                      : "Select Plan"}
                  </motion.button>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Enterprise Plan */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200 mb-12"
        >
          <div className="p-8 flex flex-col md:flex-row">
            <div className="md:w-1/2 mb-6 md:mb-0 md:pr-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                {enterprisePlan.title}
              </h2>
              <p className="text-gray-600 mb-6">{enterprisePlan.description}</p>

              <ul className="space-y-3">
                {enterprisePlan.features.map((feature, i) => (
                  <motion.li
                    key={i}
                    whileHover={{ x: 5 }}
                    className="flex items-start"
                  >
                    <FiCheck className="text-indigo-500 mt-1 mr-2 flex-shrink-0" />
                    <span className="text-gray-700">{feature}</span>
                  </motion.li>
                ))}
              </ul>
            </div>

            <div className="md:w-1/2 flex flex-col justify-center items-center bg-gray-50 rounded-lg p-8">
              <h3 className="text-xl font-bold text-gray-900 mb-4">
                Need custom volume?
              </h3>
              <p className="text-gray-600 text-center mb-6">
                Contact our sales team to discuss your specific requirements and
                get the best pricing.
              </p>
              <motion.button
                whileHover={buttonHover}
                whileTap={buttonTap}
                className="w-full max-w-xs py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors shadow-md"
              >
                Contact Sales
              </motion.button>
            </div>
          </div>
        </motion.div>

        {/* Order Summary Section */}
        <AnimatePresence>
          {selectedPlan && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-white rounded-xl shadow-xl border border-gray-200 mb-12 overflow-hidden"
            >
              <div className="p-8">
                <h3 className="text-2xl font-bold text-gray-900 mb-6">
                  Order Summary
                </h3>

                <div className="space-y-6">
                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2 }}
                    className="flex justify-between items-center pb-4 border-b border-gray-200"
                  >
                    <div>
                      <p className="font-medium text-lg text-gray-700">
                        Plan Selected
                      </p>
                      <p className="text-gray-500">
                        {selectedPlan.title} -{" "}
                        {selectedPlan.credits.toLocaleString()} credits
                      </p>
                    </div>
                    <p className="font-bold text-2xl text-blue-600">
                      ${selectedPlan.price}
                    </p>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.4 }}
                    className="bg-blue-50 p-4 rounded-lg"
                  >
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-3">
                        <div className="bg-blue-100 p-2 rounded-full">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-5 w-5 text-blue-600"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
                            />
                          </svg>
                        </div>
                        <div>
                          <p className="font-medium text-gray-700">
                            Promo Code
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                            <input
                              type="text"
                              placeholder="Enter promo code"
                              value={promoCode}
                              onChange={(e) => setPromoCode(e.target.value)}
                              className="text-sm bg-white border border-gray-300 text-gray-700 p-2 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-full"
                            />
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.98 }}
                              className="text-sm bg-blue-600 text-white px-3 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                            >
                              Apply
                            </motion.button>
                          </div>
                        </div>
                      </div>
                      <p className="text-gray-500">-$0.00</p>
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.6 }}
                    className="pt-4"
                  >
                    <div className="flex justify-between items-center">
                      <p className="font-bold text-xl text-gray-700">Total</p>
                      <p className="text-3xl font-bold text-blue-600">
                        ${selectedPlan.price}
                      </p>
                    </div>
                  </motion.div>

                  <motion.button
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.8 }}
                    whileHover={{
                      scale: 1.02,
                      boxShadow: "0 5px 15px rgba(37, 99, 235, 0.3)",
                    }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleBuyNow}
                    className="w-full mt-6 py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl flex items-center justify-center gap-3 transition-all shadow-md"
                  >
                    <span>Complete Purchase</span>
                    <motion.span
                      animate={{ x: [0, 5, 0] }}
                      transition={{ repeat: Infinity, duration: 1.5 }}
                    >
                      <FiArrowRight className="h-5 w-5" />
                    </motion.span>
                  </motion.button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* FAQ Section */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mt-16"
        >
          <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">
            Frequently Asked Questions
          </h2>
          <div className="space-y-4 max-w-4xl mx-auto">
            {[
              {
                question: "How long do my credits last?",
                answer:
                  "Your credits never expire and will roll over month to month until you use them.",
              },
              {
                question: "What payment methods do you accept?",
                answer:
                  "We accept all major credit cards (Visa, Mastercard, American Express) as well as PayPal.",
              },
              {
                question: "Can I get a refund for unused credits?",
                answer:
                  "Yes, we offer prorated refunds for any unused credits within 30 days of purchase.",
              },
              {
                question: "Do you offer discounts for non-profits?",
                answer:
                  "Absolutely! Contact our sales team at sales@example.com for special non-profit pricing.",
              },
            ].map((faq, index) => (
              <motion.div
                key={index}
                whileHover={{ scale: 1.005 }}
                className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm"
              >
                <button
                  className="w-full p-5 text-left flex justify-between items-center group"
                  onClick={() =>
                    setExpandedTier(
                      expandedTier === index + 10 ? null : index + 10
                    )
                  }
                >
                  <h3 className="font-medium text-lg text-gray-900 group-hover:text-blue-600 transition-colors">
                    {faq.question}
                  </h3>
                  {expandedTier === index + 10 ? (
                    <FiChevronUp className="text-blue-600" />
                  ) : (
                    <FiChevronDown className="text-gray-400 group-hover:text-blue-600 transition-colors" />
                  )}
                </button>
                <AnimatePresence>
                  {expandedTier === index + 10 && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 pb-5 text-gray-600">
                        {faq.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default PricingPlans;
