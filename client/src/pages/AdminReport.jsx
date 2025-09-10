import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import "../styles/adminReport.css";

const LEGEND = {
  purple: "Inflamed/Red Gums",
  yellow: "Malaligned",
  lightpink: "Receded Gums",
  red: "Stains",
  skyblue: "Attrition",
  deeppink: "Crowns",
};

export default function AdminReport() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [submission, setSubmission] = useState(null);
  const [colorsUsed, setColorsUsed] = useState([]);
  const [treatments, setTreatments] = useState({});

  useEffect(() => {
    const fetchSubmission = async () => {
      try {
        const res = await axios.get(`http://localhost:8000/api/submissions/${id}`, { withCredentials: true });
        console.log(res.data.submission.user);
        setSubmission(res.data.submission);

        const used = new Set();
        res.data.submission.annotationJson?.forEach((json) => {
          if (!json) return;
          try {
            const parsed = typeof json === "string" ? JSON.parse(json) : json;
            parsed.objects?.forEach((obj) => { if (obj.stroke && LEGEND[obj.stroke]) used.add(obj.stroke); });
          } catch {}
        });
        setColorsUsed([...used]);
      } catch {}
    };
    fetchSubmission();
  }, [id]);

  const handleDownloadReport = async () => {
    try {
      const res = await axios.post(
        `http://localhost:8000/api/reports/${id}/generate`,
        { suggestedTreatments: treatments },
        { withCredentials: true }
      );
      const reportUrl = `http://localhost:8000${res.data.reportUrl}`;
      const link = document.createElement("a");
      link.href = reportUrl;
      link.download = `Report_${submission.patientName || "Patient"}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      alert("Failed to generate/download report");
    }
  };

  const handleLogout = () => navigate("/");

  if (!submission) return <p>Loading...</p>;

  return (
    <div className="report-wrapper">
      <div className="top-bar">
        <div className="app-logo">OralVis</div>
        <button className="logout-btn" onClick={handleLogout}>Logout</button>
      </div>

      <h1 className="report-title">Report</h1>

      <section className="report-section">
        <h2>Patient Details</h2>
        <p><b>Name:</b> {submission.patientName || submission.user?.name || "Unknown"}</p>
        <p><b>Email:</b> {submission.email || submission.user?.email || "Not provided"}</p>
        <p><b>Age:</b> {submission.age || submission.user?.age || "N/A"}</p>
        <p><b>Gender:</b> {submission.gender || submission.user?.gender || "N/A"}</p>
        <p><b>Submitted on:</b> {new Date(submission.createdAt).toLocaleString()}</p>
      </section>

      <section className="report-section">
        <h2>Original Images</h2>
        <div className="image-grid">
          {submission.originalImageUrl?.map((url, i) => (
            <img key={i} src={`http://localhost:8000${url}`} alt="original" />
          ))}
        </div>
      </section>

      <section className="report-section">
        <h2>Patient Notes</h2>
        <p className="notes-box">{submission.notes || "No notes provided"}</p>
      </section>

      <section className="report-section">
        <h2>Annotated Images</h2>
        <div className="image-grid horizontal-scroll">
          {submission.annotatedImageUrl?.map((img, i) =>
            img ? <img key={i} src={`http://localhost:8000${img}`} alt="annotated" /> : null
          )}
        </div>
      </section>

      <section className="report-section">
        <h2>Treatments for Findings</h2>
        {colorsUsed.length === 0 && <p>No findings annotated.</p>}
        {colorsUsed.map((c) => (
          <div key={c} className="treatment-input">
            <label><b style={{ color: c }}>{LEGEND[c]}:</b></label>
            <input
              type="text"
              value={treatments[c] || ""}
              onChange={(e) => setTreatments({ ...treatments, [c]: e.target.value })}
              placeholder="Enter suggested treatment"
            />
          </div>
        ))}
      </section>

      <button className="generate-btn" onClick={handleDownloadReport}>Download Report</button>
    </div>
  );
}