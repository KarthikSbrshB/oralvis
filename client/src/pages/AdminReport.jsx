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
  const [adminNotes, setAdminNotes] = useState("");

  useEffect(() => {
    const fetchSubmission = async () => {
      try {
        const res = await axios.get(
          `http://localhost:8000/api/submissions/${id}`,
          { withCredentials: true }
        );
        const sub = res.data.submission;
        setSubmission(sub);

        // Colors used in annotations
        const used = new Set();
        sub.annotationJson?.forEach((json) => {
          if (!json) return;
          try {
            const parsed = typeof json === "string" ? JSON.parse(json) : json;
            parsed.objects?.forEach((obj) => {
              if (obj.stroke && LEGEND[obj.stroke]) used.add(obj.stroke);
            });
          } catch {}
        });
        setColorsUsed([...used]);

        // Load suggested treatments and admin notes
        if (sub.suggestedTreatments) setTreatments(sub.suggestedTreatments);
        if (sub.adminNotes) setAdminNotes(sub.adminNotes);
      } catch (err) {
        console.error("Failed to fetch submission:", err);
      }
    };
    fetchSubmission();
  }, [id]);

  const handleDownloadReport = async () => {
    try {
      const res = await axios.post(
        `http://localhost:8000/api/reports/${id}/generate`,
        {
          suggestedTreatments: treatments,
          adminNotes, // include admin notes in report
        },
        { withCredentials: true }
      );
      const reportUrl = res.data.reportUrl.startsWith("http")
        ? res.data.reportUrl
        : `http://localhost:8000${res.data.reportUrl}`;
      const link = document.createElement("a");
      link.href = reportUrl;
      link.download = `Report_${submission.patientName || "Patient"}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error(err);
      alert("Failed to generate/download report");
    }
  };

  const handleLogout = () => navigate("/");

  if (!submission) return <p>Loading...</p>;

  return (
    <div className="report-wrapper">
      <div className="top-bar">
        <div className="app-logo">OralVis</div>
        <button className="logout-btn" onClick={handleLogout}>
          Logout
        </button>
      </div>

      <h1 className="report-title">Report</h1>

      {/* Patient Details */}
      <section className="report-section">
        <h2>Patient Details</h2>
        <p><b>Name:</b> {submission.patientName || submission.user?.name || "Unknown"}</p>
        <p><b>Email:</b> {submission.email || submission.user?.email || "Not provided"}</p>
        <p><b>Age:</b> {submission.age || submission.user?.age || "N/A"}</p>
        <p><b>Gender:</b> {submission.gender || submission.user?.gender || "N/A"}</p>
        <p><b>Submitted on:</b> {new Date(submission.createdAt).toLocaleString()}</p>
      </section>

      {/* Original Images */}
      <section className="report-section">
        <h2>Original Images</h2>
        <div className="image-grid">
          {submission.originalImageUrl?.map((url, i) => (
            <img
              key={i}
              src={url.startsWith("http") ? url : `http://localhost:8000${url}`}
              alt="original"
            />
          ))}
        </div>
      </section>

      {/* Patient Notes */}
      <section className="report-section">
        <h2>Patient Notes</h2>
        <p className="notes-box">{submission.notes || "No notes provided"}</p>
      </section>

      {/* Annotated Images */}
      <section className="report-section">
        <h2>Annotated Images</h2>
        <div className="image-grid horizontal-scroll">
          {submission.annotatedImageUrl?.map((img, i) =>
            img ? (
              <img
                key={i}
                src={img.startsWith("http") ? img : `http://localhost:8000${img}`}
                alt="annotated"
                style={{ maxHeight: "300px", marginRight: "10px" }}
              />
            ) : null
          )}
        </div>
      </section>

      {/* Treatments / Doctor Notes */}
      <section className="report-section">
        <h2>Suggested Treatments / Findings</h2>
        {colorsUsed.length === 0 && <p>No findings annotated.</p>}
        {colorsUsed.map((c) => (
          <div key={c} className="treatment-input">
            <label><b style={{ color: c }}>{LEGEND[c]}:</b></label>
            <input
              type="text"
              value={treatments[c] || ""}
              onChange={(e) =>
                setTreatments({ ...treatments, [c]: e.target.value })
              }
              placeholder="Enter suggested treatment"
            />
          </div>
        ))}
      </section>

      {/* Admin Notes Textarea */}
      <section className="report-section">
        <h2>Doctor/Admin Notes</h2>
        <textarea
          className="admin-notes-box"
          value={adminNotes}
          onChange={(e) => setAdminNotes(e.target.value)}
          placeholder="Enter notes here..."
        />
      </section>

      <button className="generate-btn" onClick={handleDownloadReport}>
        Download Report
      </button>
    </div>
  );
}