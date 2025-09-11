import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { Canvas, FabricImage, Rect, Circle, PencilBrush } from "fabric";
import "../styles/adminAnnotate.css";

export default function AdminAnnotate() {
  const { id } = useParams();
  const navigate = useNavigate();
  const fabricRef = useRef(null);
  const [submission, setSubmission] = useState(null);
  const [index, setIndex] = useState(0);
  const [color, setColor] = useState("purple");
  const [isFreeDraw, setIsFreeDraw] = useState(false);

  const colorOptions = [
    { value: "purple", label: "Inflamed/Red Gums" },
    { value: "yellow", label: "Malaligned" },
    { value: "lightpink", label: "Receded Gums" },
    { value: "red", label: "Stains" },
    { value: "skyblue", label: "Attrition" },
    { value: "deeppink", label: "Crowns" },
  ];

  // Fetch submission
  useEffect(() => {
    axios.get(`http://localhost:8000/api/submissions/${id}`, { withCredentials: true })
      .then(res => setSubmission(res.data.submission))
      .catch(() => alert("Failed to load submission"));
  }, [id]);

  // Initialize canvas per image
  useEffect(() => {
    if (!submission || !submission.originalImageUrl?.length) return;

    (async () => {
      // Dispose old canvas
      if (fabricRef.current) {
        try { fabricRef.current.dispose(); } catch {}
        fabricRef.current = null;
      }

      const c = new Canvas("annot-canvas", { preserveObjectStacking: true });
      fabricRef.current = c;

      const DESIRED_W = 900;
      const DESIRED_H = 700;
      c.setDimensions({ width: DESIRED_W, height: DESIRED_H });

      // Load original image first
      const originalUrl = submission.originalImageUrl[index];
      let bgImg;
      try {
        bgImg = await FabricImage.fromURL(originalUrl, { crossOrigin: "anonymous" });
        const scale = Math.min(DESIRED_W / bgImg.width, DESIRED_H / bgImg.height, 1);
        bgImg.set({ left: 0, top: 0, scaleX: scale, scaleY: scale, selectable: false, evented: false });
        c.add(bgImg);
        c.sendToBack(bgImg);
      } catch (err) {
        console.error("Failed to load original image:", err);
      }

      // Overlay annotation JSON if exists
      const savedJson = submission.annotationJson?.[index];
      if (savedJson) {
        // Temporarily remove background before loading JSON to prevent it from being overwritten
        c.remove(bgImg);
        c.loadFromJSON(savedJson, () => {
          // Add background back to bottom
          if (bgImg) c.add(bgImg).sendToBack();
          c.requestRenderAll();
        });
      } else {
        c.requestRenderAll();
      }

      // Delete objects with Delete/Backspace
      const handleKeyDown = e => {
        if (e.key === "Delete" || e.key === "Backspace") {
          const active = c.getActiveObject();
          if (active) {
            c.remove(active);
            c.discardActiveObject();
            c.requestRenderAll();
          }
        }
      };
      window.addEventListener("keydown", handleKeyDown);

      return () => {
        window.removeEventListener("keydown", handleKeyDown);
        if (fabricRef.current) {
          try { fabricRef.current.dispose(); } catch {}
          fabricRef.current = null;
        }
      };
    })();
  }, [submission, index]);

  const addRect = () => {
    const c = fabricRef.current;
    if (!c) return;
    const rect = new Rect({ left: 50, top: 50, width: 120, height: 80, fill: "transparent", stroke: color, strokeWidth: 3 });
    c.add(rect);
    c.setActiveObject(rect);
    c.requestRenderAll();
  };

  const addCircle = () => {
    const c = fabricRef.current;
    if (!c) return;
    const circle = new Circle({ left: 80, top: 80, radius: 40, fill: "transparent", stroke: color, strokeWidth: 3 });
    c.add(circle);
    c.setActiveObject(circle);
    c.requestRenderAll();
  };

  const toggleFreeDraw = () => {
    const c = fabricRef.current;
    if (!c) return;
    const newState = !isFreeDraw;
    setIsFreeDraw(newState);
    c.isDrawingMode = newState;
    if (newState) {
      c.freeDrawingBrush = new PencilBrush(c);
      c.freeDrawingBrush.color = color;
      c.freeDrawingBrush.width = 3;
    } else {
      c.selection = true;
      c.forEachObject(obj => obj.selectable = true);
    }
    c.requestRenderAll();
  };

  useEffect(() => {
    if (isFreeDraw && fabricRef.current?.freeDrawingBrush) {
      fabricRef.current.freeDrawingBrush.color = color;
    }
  }, [color, isFreeDraw]);

  const handleSaveCurrent = async () => {
    const c = fabricRef.current;
    if (!c) return;
    c.requestRenderAll();
    const json = c.toJSON();
    const png = c.toDataURL({ format: "png" });

    const annotatedImages = [...(submission.annotatedImageUrl || Array(submission.originalImageUrl.length).fill(null))];
    const annotationJson = [...(submission.annotationJson || Array(submission.originalImageUrl.length).fill(null))];

    annotatedImages[index] = png;
    annotationJson[index] = json;

    try {
      await axios.post(
        `http://localhost:8000/api/annotations/${id}/annotate`,
        { annotationJson, annotatedImages },
        { withCredentials: true }
      );

      setSubmission(prev => ({ ...prev, annotationJson, annotatedImageUrl: annotatedImages }));
      alert(`Saved annotation for image ${index + 1}`);
    } catch (err) {
      console.error(err);
      alert("Save failed");
    }
  };

  const handleLogout = async () => {
    try {
      await axios.post("http://localhost:8000/auth/logout", {}, { withCredentials: true });
      navigate("/");
    } catch {}
  };

  if (!submission) return <p>Loading...</p>;

  return (
    <div className="annotate-wrapper">
      <div className="top-bar">
        <div className="app-title">OralVis</div>
        <button className="logout-btn" onClick={handleLogout}>Logout</button>
      </div>

      <div className="annotate-body">
        <div className="legend">
          {colorOptions.map(c => (
            <div key={c.value} className="legend-item">
              <span className="legend-color" style={{ backgroundColor: c.value }}></span>
              <span>{c.label}</span>
            </div>
          ))}
        </div>

        <div className="canvas-area">
          <h2 className="page-title">Annotate Submission</h2>
          <div className="canvas-wrapper"><canvas id="annot-canvas"></canvas></div>
          <div className="nav-bar">
            <button className="close-button" disabled={index===0} onClick={() => setIndex(i=>i-1)}>Prev</button>
            <span className="toolbar-text">Image {index+1} of {submission.originalImageUrl.length}</span>
            <button className="close-button" disabled={index===submission.originalImageUrl.length-1} onClick={() => setIndex(i=>i+1)}>Next</button>
          </div>
        </div>

        <div className="tools">
          <select className="color-select" value={color} onChange={e => setColor(e.target.value)}>
            {colorOptions.map(c => <option key={c.value} value={c.value}>{c.value}</option>)}
          </select>
          <button className="upload-button" onClick={addRect}>Rectangle</button>
          <button className="upload-button" onClick={addCircle}>Circle</button>
          <button className="upload-button" onClick={toggleFreeDraw}>{isFreeDraw ? "Disable Free Draw" : "Enable Free Draw"}</button>
          <button className="upload-button" onClick={handleSaveCurrent}>Save Annotation</button>
          <button className="generate-button" onClick={() => navigate(`/admin/report/${submission._id}`)}>Generate Report</button>
          <button className="delete-button" onClick={() => navigate("/admin/dashboard")}>Back to Dashboard</button>
        </div>
      </div>
    </div>
  );
}