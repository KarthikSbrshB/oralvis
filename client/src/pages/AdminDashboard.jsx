import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "../styles/adminDashboard.css";

function AdminDashboard() {
  const [submissions, setSubmissions] = useState([]);
  const [selectedSub, setSelectedSub] = useState(null);
  const [sortOrder, setSortOrder] = useState("desc");
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const API_BASE = "http://localhost:8000";

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const fetchSubmissions = async () => {
    try {
      const res = await axios.get(`${API_BASE}/api/submissions/all`, { withCredentials: true });
      setSubmissions(res.data.submissions);
    } catch {
      navigate("/");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await axios.post(`${API_BASE}/auth/logout`, {}, { withCredentials: true });
      navigate("/");
    } catch (err) {
      console.error(err);
    }
  };

  const filteredSubs = submissions.sort((a, b) =>
    sortOrder === "asc"
      ? new Date(a.createdAt) - new Date(b.createdAt)
      : new Date(b.createdAt) - new Date(a.createdAt)
  );

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="dashboard-wrapper">
      <div className="top-bar">
        <div className="app-title">OralVis</div>
        <button className="logout-btn" onClick={handleLogout}>Logout</button>
      </div>

      <div className="sub-header">
        <select value={sortOrder} onChange={e => setSortOrder(e.target.value)}>
          <option value="desc">Newest First</option>
          <option value="asc">Oldest First</option>
        </select>
      </div>

      <div className="submissions-list">
        {filteredSubs.map(sub => (
          <div key={sub._id} className="submission-card" onClick={() => setSelectedSub(sub)}>
            <div className="submission-left">
              <p><strong>Patient:</strong> {sub.patientName}</p>
              <p>{sub.notes || "No notes provided"}</p>
              <p className="submission-date">{new Date(sub.createdAt).toLocaleString()}</p>
            </div>
            <div className="submission-right">
              {sub.originalImageUrl[0] && <img src={`${API_BASE}${sub.originalImageUrl[0]}`} alt="thumb" />}
            </div>
          </div>
        ))}
      </div>

      {selectedSub && (
        <div className="modal-overlay" onClick={() => setSelectedSub(null)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Submission Details</h2>
              <span className="submission-date">{new Date(selectedSub.createdAt).toLocaleString()}</span>
            </div>

            <p><strong>Patient:</strong> {selectedSub.patientName}</p>
            <p><strong>Email:</strong> {selectedSub.email}</p>

            <div className="modal-section">
              <h4>Notes</h4>
              <p className="notes-text">{selectedSub.notes || "No notes provided"}</p>
            </div>

            <div className="modal-section">
              <h4>Original Images</h4>
              <div className="images-grid">
                {selectedSub.originalImageUrl.map((img, i) => (
                  <img key={i} src={`${API_BASE}${img}`} alt="original" />
                ))}
              </div>
            </div>

            {selectedSub.annotatedImageUrl?.length > 0 && (
              <div className="modal-section">
                <h4>Annotated Images</h4>
                <div className="images-grid">
                  {selectedSub.annotatedImageUrl.map((img, i) => (
                    <img key={i} src={`${API_BASE}${img}`} alt="annotated" />
                  ))}
                </div>
              </div>
            )}

            {selectedSub.reportUrl && (
              <a href={`${API_BASE}/api/reports/${selectedSub._id}/download`} target="_blank" rel="noreferrer" className="download-link">
                Download Report
              </a>
            )}

            <div className="modal-actions">
              <button className="annotate-button" onClick={() => navigate(`/admin/submission/${selectedSub._id}`)}>Annotate</button>
              <button className="delete-button" onClick={async () => {
                if (!window.confirm("Are you sure?")) return;
                await axios.delete(`${API_BASE}/api/submissions/${selectedSub._id}`, { withCredentials: true });
                setSubmissions(submissions.filter(s => s._id !== selectedSub._id));
                setSelectedSub(null);
              }}>Delete</button>
              <button className="close-button" onClick={() => setSelectedSub(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;