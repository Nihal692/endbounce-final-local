// src/pages/Settings/Invoice.jsx
import React from "react";

const Invoice = () => {
  return (
    <div>
      <br></br>
      <br></br>
      <br></br>
      <h2 className="text-2xl font-semibold mb-6 text-gray-900">
        Invoice Settings
      </h2>
      <form className="grid grid-cols-2 gap-4 max-w-3xl">
        <div>
          <label className="block font-medium text-gray-900">
            Company Name
          </label>
          <input
            type="text"
            className="w-full border px-3 py-2 rounded text-gray-900"
            defaultValue="Endbounce"
          />
        </div>
        <div>
          <label className="block font-medium text-gray-900">
            VAT/EIN Number
          </label>
          <input
            type="text"
            className="w-full border text-gray-900 px-3 py-2 rounded"
          />
        </div>
        <div>
          <label className="block font-medium text-gray-900">
            Address Line 1
          </label>
          <input
            type="text"
            className="w-full border px-3 py-2 rounded text-gray-900"
            defaultValue="3690 Orange Pl"
          />
        </div>
        <div>
          <label className="block font-medium text-gray-900">
            Address Line 2
          </label>
          <input
            type="text"
            className="w-full border px-3 py-2 rounded text-gray-900"
            defaultValue="Suite 310"
          />
        </div>
        <div>
          <label className="block font-medium text-gray-900">City</label>
          <input
            type="text"
            className="w-full border px-3 py-2 rounded text-gray-900"
            defaultValue="NeverBounce"
          />
        </div>
        <div>
          <label className="block font-medium text-gray-900">
            State/Province
          </label>
          <input
            type="text"
            className="w-full border px-3 py-2 rounded text-gray-900"
            defaultValue="Ohio"
          />
        </div>
        <div>
          <label className="block font-medium text-gray-900">
            Zipcode/Postal Code
          </label>
          <input
            type="text"
            className="w-full border text-gray-900 px-3 py-2 rounded"
          />
        </div>
        <div>
          <label className="block font-medium text-gray-900">Country</label>
          <input
            type="text"
            className="w-full border text-gray-900 px-3 py-2 rounded"
          />
        </div>
        <div className="col-span-2">
          <button className="bg-blue-600 text-white px-4 py-2 rounded">
            Save
          </button>
        </div>
      </form>
    </div>
  );
};

export default Invoice;
