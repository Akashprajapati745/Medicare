import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiUploadCloud, FiX, FiCrosshair, FiCheckCircle, FiSend, FiArrowLeft, FiMapPin } from "react-icons/fi";
import { FaShieldHeart } from "react-icons/fa6";
import { userApi } from "../services/medicareApi";
import { useToast } from "../context/ToastContext";
import PageHeader from "../components/ui/PageHeader";
import { FormField } from "../components/ui/FormField";
import { Alert, Spinner } from "../components/ui/Feedback";

const TYPES = ["image/jpeg", "image/jpg", "image/png"];
const MAX = 5 * 1024 * 1024;

export default function UploadPrescription() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [city, setCity] = useState("");
  const [coords, setCoords] = useState(null);
  const [locBusy, setLocBusy] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const inputRef = useRef(null);
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const choose = (f) => {
    if (!f) return;
    if (!TYPES.includes(f.type)) return setErrors((e) => ({ ...e, file: "Only JPG, JPEG and PNG images are allowed." }));
    if (f.size > MAX) return setErrors((e) => ({ ...e, file: "Image is too large. Maximum file size is 5 MB." }));
    setErrors((e) => ({ ...e, file: "" }));
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };
  const clear = () => { setFile(null); setPreview(null); if (inputRef.current) inputRef.current.value = ""; };

  const getLocation = () => {
    if (!navigator.geolocation) return toast.error("Geolocation is not supported by your browser.");
    setLocBusy(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords: c }) => { setCoords({ latitude: c.latitude, longitude: c.longitude }); setLocBusy(false); toast.success("Location captured."); },
      () => { setLocBusy(false); toast.error("Unable to get your current location."); }
    );
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!file) errs.file = "Please upload a prescription image.";
    if (!city.trim()) errs.city = "Please enter your city.";
    setErrors(errs);
    setServerError("");
    if (Object.keys(errs).length) return;

    const fd = new FormData();
    fd.append("city", city.trim());
    if (coords) { fd.append("latitude", coords.latitude); fd.append("longitude", coords.longitude); }
    fd.append("prescription", file); // file last so text fields are parsed first
    setBusy(true);
    try {
      const res = await userApi.uploadPrescription(fd);
      res.level === "success" ? toast.success(res.message) : toast.error(res.message);
      navigate(`/medicare/user/prescriptions/${res.prescriptionId}`);
    } catch (err) {
      setServerError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container container-sm">
      <PageHeader eyebrow="MEDICARE Prescription" title="Upload Your Prescription" text="Upload a clear image of your prescription and provide your location so we can find medical shops near you." />
      <form className="card stack fade-up" onSubmit={submit} noValidate>
        {serverError && <Alert>{serverError}</Alert>}

        <div className="field">
          <label>Prescription Image</label>
          {preview ? (
            <div className="preview">
              <img src={preview} alt="Selected prescription preview" />
              <button type="button" className="icon-btn remove danger" onClick={clear} aria-label="Remove image"><FiX /></button>
            </div>
          ) : (
            <label
              className={`dropzone ${drag ? "drag" : ""} ${errors.file ? "invalid" : ""}`}
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => { e.preventDefault(); setDrag(false); choose(e.dataTransfer.files?.[0]); }}
            >
              <input ref={inputRef} type="file" accept="image/png,image/jpeg" onChange={(e) => choose(e.target.files?.[0])} />
              <div className="icon-box lg"><FiUploadCloud /></div>
              <h3>Upload prescription</h3>
              <p>Drag &amp; drop or click to select a clear image of your prescription.</p>
            </label>
          )}
          {errors.file ? <span className="field-error">{errors.file}</span> : <span className="field-hint">JPG, JPEG or PNG files only. Maximum file size: 5 MB.</span>}
        </div>

        <FormField id="city" label="City" placeholder="Enter your city" value={city} onChange={(e) => { setCity(e.target.value); setErrors({ ...errors, city: "" }); }} error={errors.city} hint="Your prescription will be sent to medical shops in this city." />

        <div className="loc-box">
          <div className="icon-box"><FiMapPin /></div>
          <div className="grow"><h3>Use your current location</h3><p>This helps MEDICARE find relevant medical shops near you.</p></div>
          <button type="button" className={`btn ${coords ? "btn-success" : "btn-ghost"}`} onClick={getLocation} disabled={locBusy}>
            {locBusy ? <><Spinner /> Getting Location...</> : coords ? <><FiCheckCircle /> Location Selected</> : <><FiCrosshair /> Use Current Location</>}
          </button>
        </div>

        <div className="note-box"><FaShieldHeart style={{ marginTop: 3, flexShrink: 0 }} /><span>Your prescription will only be used to identify medicines and find suitable medical shops in your selected location.</span></div>

        <button className="btn btn-primary btn-lg btn-block" disabled={busy}>
          {busy ? <><Spinner /> Uploading…</> : <><FiSend /> Find Available Medical Shops</>}
        </button>
      </form>
      <div style={{ marginTop: 20 }}><Link to="/medicare/user/dashboard" className="back-link"><FiArrowLeft /> Back to Dashboard</Link></div>
    </div>
  );
}
