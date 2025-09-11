import { useEffect, useState } from "react";
import axios from "axios";
import "../styles/patientDashboard.css";

export default function PatientDashboard() {
  const [submissions, setSubmissions] = useState([]);
  const [selectedSub, setSelectedSub] = useState(null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [files, setFiles] = useState([]);
  const [notes, setNotes] = useState("");
  const [dateSort, setDateSort] = useState("newest");

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const fetchSubmissions = async () => {
    try {
      const res = await axios.get("http://localhost:8000/api/submissions", { withCredentials: true });
      setSubmissions(res.data.submissions);
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpload = async () => {
    const formData = new FormData();
    files.forEach(f => formData.append("images", f));
    formData.append("notes", notes);

    try {
      await axios.post("http://localhost:8000/api/submissions", formData, {
        withCredentials: true,
        headers: { "Content-Type": "multipart/form-data" },
      });
      setShowNewModal(false);
      setFiles([]);
      setNotes("");
      fetchSubmissions();
    } catch (err) {
      console.error(err);
      alert("Upload failed");
    }
  };

  const handleLogout = async () => {
    try {
      await axios.post("http://localhost:8000/auth/logout", {}, { withCredentials: true });
      window.location.href = "/";
    } catch (err) {
      console.error(err);
    }
  };

  const sortedSubs = [...submissions].sort((a, b) =>
    dateSort === "newest" ? new Date(b.createdAt) - new Date(a.createdAt) : new Date(a.createdAt) - new Date(b.createdAt)
  );

  return (
    <div className="dashboard-wrapper">
      <div className="top-bar">
        <div className="app-title">OralVis</div>
        <button className="logout-btn" onClick={handleLogout}>Logout</button>
      </div>

      <div className="sub-header">
        <select value={dateSort} onChange={e => setDateSort(e.target.value)}>
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
        </select>
        <button className="new-submission-btn" onClick={() => setShowNewModal(true)}>+ New Submission</button>
      </div>

      <div className="submissions-list">
        {sortedSubs.map(sub => (
          <div key={sub._id} className="submission-card" onClick={() => setSelectedSub(sub)}>
            <div className="submission-left">
              <p className="submission-date">{new Date(sub.createdAt).toLocaleString()}</p>
              <p className="sub-notes">{sub.notes || "No notes"}</p>
            </div>
            <div className="submission-right">
              {sub.originalImageUrl[0] && <img src={sub.originalImageUrl[0]} alt="thumb" />}
            </div>
          </div>
        ))}
      </div>

      {/* New Submission Modal */}
      {showNewModal && (
        <div className="modal-overlay" onClick={() => setShowNewModal(false)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <h2>New Submission</h2>
            <input type="file" multiple onChange={e => setFiles(Array.from(e.target.files))} />
            <div className="preview-images">
              {files.map((f, i) => <img key={i} src={URL.createObjectURL(f)} alt="preview" />)}
            </div>
            <textarea
              placeholder="Add notes..."
              value={notes}
              onChange={e => setNotes(e.target.value)}
              className="notes-input"
            />
            <div className="modal-actions">
              <button className="upload-button" onClick={handleUpload}>Submit</button>
              <button className="close-button" onClick={() => setShowNewModal(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Submission Details Modal */}
      {selectedSub && (
        <div className="modal-overlay" onClick={() => setSelectedSub(null)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Submission Details</h2>
              <span className="submission-date">{new Date(selectedSub.createdAt).toLocaleString()}</span>
            </div>

            <div className="modal-section">
              <h4>Notes</h4>
              <p className="notes-text">{selectedSub.notes || "No notes provided"}</p>
            </div>

            <div className="modal-section">
              <h4>Original Images</h4>
              <div className="images-grid">
                {selectedSub.originalImageUrl.map((img, i) => (
                  <img key={i} src={img} alt="original" />
                ))}
              </div>
            </div>

            {selectedSub.annotatedImageUrl?.length > 0 && (
              <div className="modal-section">
                <h4>Annotated Images</h4>
                <div className="images-grid">
                  {selectedSub.annotatedImageUrl.map((img, i) => (
                    <img key={i} src={img} alt="annotated" />
                  ))}
                </div>
              </div>
            )}

            {selectedSub.reportUrl && (
              <a
                href={selectedSub.reportUrl.startsWith("http") ? selectedSub.reportUrl : `http://localhost:8000${selectedSub.reportUrl}`}
                target="_blank"
                rel="noreferrer"
                className="download-link"
              >
                Download Report
              </a>
            )}

            <div className="modal-actions">
              <button className="delete-button" onClick={async () => {
                if (!window.confirm("Are you sure?")) return;
                try {
                  await axios.delete(`http://localhost:8000/api/submissions/${selectedSub._id}`, { withCredentials: true });
                  setSubmissions(submissions.filter(s => s._id !== selectedSub._id));
                  setSelectedSub(null);
                } catch (err) {
                  console.error(err);
                  alert("Delete failed");
                }
              }}>Delete Submission</button>
              <button className="close-button" onClick={() => setSelectedSub(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}