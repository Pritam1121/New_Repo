import { useState } from 'react';
import axios from 'axios';
import * as XLSX from 'xlsx';

function App() {
  const [file, setFile] = useState(null);
  const [headers, setHeaders] = useState([]);
  const [mapping, setMapping] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const dbColumns = ['name', 'price', 'category', 'email'];

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile && selectedFile.size > 5 * 1024 * 1024) {
      alert('File too large! Max 5MB.');
      e.target.value = '';
      return;
    }
    setFile(selectedFile);

    if (selectedFile) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json(sheet, { header: 1 });
        setHeaders(json[0] || []);
        setMapping({});
        setMessage('');
      };
      reader.readAsArrayBuffer(selectedFile);
    }
  };

  const updateMapping = (excelCol, dbCol) => {
    if (dbCol) {
      setMapping(prev => ({ ...prev, [excelCol]: dbCol }));
    } else {
      setMapping(prev => {
        const newMap = { ...prev };
        delete newMap[excelCol];
        return newMap;
      });
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setMessage('Please select a file.');
      return;
    }
    if (Object.keys(mapping).length === 0) {
      setMessage('Please map at least one column.');
      return;
    }

    setLoading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('mapping', JSON.stringify(mapping));

    try {
      const res = await axios.post('http://localhost:5000/api/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setMessage(`Success: ${res.data.count} rows inserted into MongoDB!`);
      setFile(null);
      setHeaders([]);
      setMapping({});
      document.querySelector('input[type="file"]').value = '';
    } catch (error) {
      setMessage(`Error: ${error.response?.data?.error || error.response?.data?.errors?.join(', ') || error.message}`);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-8">
      <div className="max-w-2xl w-full">
        <h1 className="text-3xl font-bold text-center mb-8 text-gray-800">Excel Upload & MongoDB Mapper</h1>
        
        <div className="bg-white p-6 rounded-lg shadow-md space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Select Excel File (≤5MB)</label>
            <input
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFileChange}
              className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={loading}
            />
          </div>
          
          {headers.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold mb-3 text-gray-800">Map Excel Columns to MongoDB Fields</h3>
              <p className="text-sm text-gray-600 mb-3">Select a DB field for each Excel column:</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {headers.map((header) => (
                  <div key={header} className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">{header} →</label>
                    <select
                      value={mapping[header] || ''}
                      onChange={(e) => updateMapping(header, e.target.value)}
                      className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      disabled={loading}
                    >
                      <option value="">No Mapping</option>
                      {dbColumns.map(col => (
                        <option key={col} value={col} disabled={Object.values(mapping).includes(col)}>
                          {col}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
              <p className="text-sm text-gray-500 mt-2">
                Current Mapping: {JSON.stringify(mapping)}
              </p>
            </div>
          )}
          
          <button
            onClick={handleUpload}
            disabled={loading || !file}
            className="w-full bg-blue-500 text-white py-3 rounded-md hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            {loading ? 'Uploading...' : 'Upload & Store in MongoDB'}
          </button>
          
          {message && (
            <div className={`p-3 rounded-md text-center font-medium ${
              message.includes('Success') ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
            }`}>
              {message}
            </div>
          )}
        </div>

        <div className="mt-8 p-4 bg-gray-50 rounded-lg">
          <h3 className="text-lg font-semibold mb-2">Notes:</h3>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>• Ensure Excel has headers in the first row.</li>
            <li>• Validation: Name ≥3 chars, Price 0, Category (Electronics/Clothing/Books), Email optional/valid.</li>
            <li>• Invalid rows skipped; check backend logs for details.</li>
            <li>• Backend must be running on port 5000.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default App;