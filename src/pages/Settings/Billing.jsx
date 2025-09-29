// src/pages/Settings/Billing.jsx
import React from "react";

const Billing = () => {
  return (
    <div>
      <br></br>
      <br></br>
      <br></br>
      <h2 className="text-2xl font-semibold mb-6 text-gray-900">
        Billing Method
      </h2>
      <form className="space-y-4 max-w-xl">
        <div>
          <label className="block font-medium mb-1 text-gray-900">
            Billing Type
          </label>
          <div className="space-y-2">
            <label className="block text-gray-900">
              <input
                type="radio"
                name="billing"
                defaultChecked
                className="mr-2 "
              />{" "}
              Pay As You Go
            </label>
            <label className="block text-gray-900">
              <input type="radio" name="billing" className="mr-2" /> Monthly
              Billing
            </label>
          </div>
        </div>
        <button className="bg-blue-600 text-white px-4 py-2 rounded">
          Save
        </button>
      </form>
    </div>
  );
};

export default Billing;
