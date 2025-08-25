const { useState, useEffect, useMemo } = React;

// Random data for the timetable, now with an optional "class" field
const initialTimetable = {
  Monday: [],
  Tuesday: [],
  Wednesday: [],
  Thursday: [],
  Friday: [],
};

const initialColors = {
  dayBg: "#ffffff",
  timeCell: "#f1f5f9",
  teacherText: "#475569",
  subjectText: "#0f172a",
};

const TimetableApp = () => {
  const [timetable, setTimetable] = useState(
    () => JSON.parse(localStorage.getItem("timetable")) || initialTimetable
  );
  const [colors, setColors] = useState(
    () => JSON.parse(localStorage.getItem("colors")) || initialColors
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCustomizeOpen, setIsCustomizeOpen] = useState(false);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [editingSubject, setEditingSubject] = useState(null);
  const [selectedDay, setSelectedDay] = useState("");
  const [draggedItem, setDraggedItem] = useState(null);
  const [dragOverCell, setDragOverCell] = useState(null);

  useEffect(
    () => localStorage.setItem("timetable", JSON.stringify(timetable)),
    [timetable]
  );
  useEffect(
    () => localStorage.setItem("colors", JSON.stringify(colors)),
    [colors]
  );
  useEffect(() => {
    lucide.createIcons();
  }, [
    isModalOpen,
    isCustomizeOpen,
    isResetConfirmOpen,
    isDeleteConfirmOpen,
    timetable,
  ]);

  const handleAddSubject = (day) => {
    setSelectedDay(day);
    setEditingSubject(null);
    setIsModalOpen(true);
  };

  const handleEditSubject = (subject, day) => {
    setSelectedDay(day);
    setEditingSubject(subject);
    setIsModalOpen(true);
  };

  const handleDeleteSubject = (subjectId, day) => {
    setItemToDelete({ subjectId, day });
    setIsDeleteConfirmOpen(true);
  };

  const saveSubject = (subjectData) => {
    setTimetable((prev) => {
      const newTimetable = { ...prev };
      const daySubjects = [...(newTimetable[selectedDay] || [])];
      if (editingSubject) {
        const index = daySubjects.findIndex((s) => s.id === editingSubject.id);
        if (index !== -1)
          daySubjects[index] = { ...daySubjects[index], ...subjectData };
      } else {
        daySubjects.push({ id: Date.now(), ...subjectData });
      }
      newTimetable[selectedDay] = daySubjects;
      return newTimetable;
    });
    setIsModalOpen(false);
  };

  const confirmDeleteSubject = () => {
    if (!itemToDelete) return;
    const { subjectId, day } = itemToDelete;
    setTimetable((prev) => ({
      ...prev,
      [day]: prev[day].filter((s) => s.id !== subjectId),
    }));
    setIsDeleteConfirmOpen(false);
    setItemToDelete(null);
  };

  const handleReset = () => {
    setTimetable(initialTimetable);
    setColors(initialColors);
    localStorage.removeItem("timetable");
    localStorage.removeItem("colors");
    setIsResetConfirmOpen(false);
  };

  const exportToPdf = () => {
    const element = document.getElementById("timetable-to-export");
    const elementToExport = element.cloneNode(true);
    elementToExport
      .querySelectorAll(".hide-on-export")
      .forEach((el) => el.remove());
    elementToExport.querySelectorAll(".subject-card p").forEach((p) => {
      p.style.whiteSpace = "nowrap";
    });
    const opt = {
      margin: 0.5,
      filename: "my-timetable.pdf",
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: "in", format: "letter", orientation: "landscape" },
    };
    html2pdf().from(elementToExport).set(opt).save();
  };

  const maxRows = useMemo(() => {
    if (!timetable || Object.keys(timetable).length === 0) return 1;
    return Math.max(1, ...Object.values(timetable).map((day) => day.length));
  }, [timetable]);

  const onDragStart = (e, subject, day, index) => {
    setDraggedItem({ subject, fromDay: day, fromIndex: index });
    e.dataTransfer.effectAllowed = "move";
  };

  const onDragEnd = () => {
    setDraggedItem(null);
    setDragOverCell(null);
  };

  const onDrop = (e, toDay, toIndex) => {
    if (!draggedItem) return;
    const { subject, fromDay, fromIndex } = draggedItem;

    setTimetable((prev) => {
      const newTimetable = JSON.parse(JSON.stringify(prev));

      // Pad arrays to maxRows to create a grid for manipulation
      const grid = {};
      const currentMaxRows = Math.max(
        0,
        ...Object.values(newTimetable).map((d) => d.length)
      );
      const days = Object.keys(initialTimetable);

      days.forEach((day) => {
        grid[day] = [...(newTimetable[day] || [])];
        while (grid[day].length < currentMaxRows) grid[day].push(null);
      });

      // Perform the swap
      const targetItem = grid[toDay][toIndex] || null;
      grid[toDay][toIndex] = subject;
      grid[fromDay][fromIndex] = targetItem;

      // Unpad and set the new state
      days.forEach((day) => {
        newTimetable[day] = grid[day].filter(Boolean);
      });

      return newTimetable;
    });

    onDragEnd();
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900">
            My Weekly Timetable
          </h1>
          <p className="text-base sm:text-lg text-gray-600 mt-2">
            Organize your schedule, your way.
          </p>
        </header>

        <div className="flex flex-wrap justify-center gap-3 mb-8">
          <button
            onClick={() => setIsCustomizeOpen(true)}
            className="flex items-center gap-2 bg-indigo-600 text-white font-semibold py-2 px-4 rounded-lg shadow-md hover:bg-indigo-700 transition-all text-sm sm:text-base"
          >
            <i data-lucide="palette"></i> Customize
          </button>
          <button
            onClick={() => setIsResetConfirmOpen(true)}
            className="flex items-center gap-2 bg-red-500 text-white font-semibold py-2 px-4 rounded-lg shadow-md hover:bg-red-600 transition-all text-sm sm:text-base"
          >
            <i data-lucide="refresh-cw"></i> Reset
          </button>
          <button
            onClick={exportToPdf}
            className="flex items-center gap-2 bg-green-500 text-white font-semibold py-2 px-4 rounded-lg shadow-md hover:bg-green-600 transition-all text-sm sm:text-base"
          >
            <i data-lucide="download"></i> Export PDF
          </button>
        </div>

        <div
          id="timetable-to-export"
          className="overflow-x-auto bg-white rounded-xl shadow-lg p-2 sm:p-4"
        >
          <div className="min-w-[1000px] md:min-w-full">
            <div className="grid grid-cols-5">
              {Object.keys(initialTimetable).map((day) => (
                <div
                  key={day}
                  className="text-center font-bold text-lg p-3 border-b-2 border-gray-200 md:border-r last:md:border-r-0"
                  style={{ backgroundColor: colors.dayBg }}
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid-rows-auto">
              {[...Array(maxRows)].map((_, rowIndex) => (
                <div
                  key={rowIndex}
                  className="grid grid-cols-5 border-b-2 border-[rgb(244,234,234)]"
                >
                  {Object.keys(initialTimetable).map((day) => {
                    const subject = (timetable[day] || [])[rowIndex];
                    const cellId = `${day}-${rowIndex}`;
                    return (
                      <div
                        key={cellId}
                        className={`p-2 min-h-[140px] md:border-r last:md:border-r-0 relative transition-colors ${
                          dragOverCell === cellId ? "drag-over" : ""
                        }`}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragOverCell(cellId);
                        }}
                        onDragLeave={() => setDragOverCell(null)}
                        onDrop={(e) => onDrop(e, day, rowIndex)}
                      >
                        {subject ? (
                          <div
                            className="subject-card bg-white p-2 sm:p-3 rounded-lg shadow-sm border border-gray-200 hover:shadow-md group h-full"
                            draggable
                            onDragStart={(e) =>
                              onDragStart(e, subject, day, rowIndex)
                            }
                            onDragEnd={onDragEnd}
                          >
                            <div className="flex justify-between items-start">
                              <div>
                                <p
                                  className="font-bold"
                                  style={{ color: colors.subjectText }}
                                >
                                  {subject.subject}
                                </p>
                                <p
                                  className="text-sm"
                                  style={{ color: colors.teacherText }}
                                >
                                  {subject.teacher}
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                  Room: {subject.room}
                                </p>
                                {subject.class && (
                                  <p className="text-xs text-gray-500 mt-1">
                                    Class: {subject.class}
                                  </p>
                                )}
                              </div>
                              <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                  onClick={() =>
                                    handleEditSubject(subject, day)
                                  }
                                  className="text-blue-500 hover:text-blue-700"
                                >
                                  <i
                                    data-lucide="edit-2"
                                    className="w-4 h-4"
                                  ></i>
                                </button>
                                <button
                                  onClick={() =>
                                    handleDeleteSubject(subject.id, day)
                                  }
                                  className="text-red-500 hover:text-red-700"
                                >
                                  <i
                                    data-lucide="trash-2"
                                    className="w-4 h-4"
                                  ></i>
                                </button>
                              </div>
                            </div>
                            <div
                              className="absolute bottom-2 left-2 right-2 text-xs font-medium mt-2 p-1 rounded"
                              style={{ backgroundColor: colors.timeCell }}
                            >
                              {subject.time}
                            </div>
                          </div>
                        ) : (timetable[day] || []).length === 0 &&
                          rowIndex === 0 ? (
                          <div className="hide-on-export flex items-center justify-center h-full text-gray-400 font-semibold p-4">
                            TODAY OFF
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-5 hide-on-export">
              {Object.keys(initialTimetable).map((day) => (
                <div key={day} className="p-2 md:border-r last:md:border-r-0">
                  <button
                    onClick={() => handleAddSubject(day)}
                    className="w-full flex items-center justify-center gap-2 text-xs sm:text-sm text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 border-2 border-dashed border-gray-300 rounded-lg p-2 sm:p-3 transition-all"
                  >
                    <i data-lucide="plus-circle" className="w-4 h-4"></i> Add
                    Subject
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      {isModalOpen && (
        <SubjectModal
          subject={editingSubject}
          day={selectedDay}
          onSave={saveSubject}
          onClose={() => setIsModalOpen(false)}
        />
      )}
      {isCustomizeOpen && (
        <CustomizeModal
          colors={colors}
          onColorChange={(e) =>
            setColors((prev) => ({
              ...prev,
              [e.target.name]: e.target.value,
            }))
          }
          onClose={() => setIsCustomizeOpen(false)}
        />
      )}
      {isResetConfirmOpen && (
        <ConfirmModal
          title="Reset Timetable?"
          message="This will erase all subjects and customizations. This action cannot be undone."
          onConfirm={handleReset}
          onCancel={() => setIsResetConfirmOpen(false)}
        />
      )}
      {isDeleteConfirmOpen && (
        <ConfirmModal
          title="Delete Subject?"
          message="Are you sure you want to remove this subject?"
          onConfirm={confirmDeleteSubject}
          onCancel={() => {
            setIsDeleteConfirmOpen(false);
            setItemToDelete(null);
          }}
        />
      )}
    </div>
  );
};

const SubjectModal = ({ subject, day, onSave, onClose }) => {
  const [formData, setFormData] = useState({
    subject: subject?.subject || "",
    teacher: subject?.teacher || "",
    time: subject?.time || "",
    room: subject?.room || "",
    class: subject?.class || "",
  });
  const handleChange = (e) =>
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  const handleSubmit = (e) => {
    e.preventDefault();
    if (formData.subject && formData.teacher && formData.time && formData.room)
      onSave(formData);
    else alert("Please fill all required fields.");
  };
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold">
            {subject ? "Edit Subject" : "Add Subject"} to {day}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-800"
          >
            <i data-lucide="x" className="w-6 h-6"></i>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="subject"
              className="block text-sm font-medium text-gray-700"
            >
              Subject Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="subject"
              value={formData.subject}
              onChange={handleChange}
              className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              required
            />
          </div>
          <div>
            <label
              htmlFor="teacher"
              className="block text-sm font-medium text-gray-700"
            >
              Teacher Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="teacher"
              value={formData.teacher}
              onChange={handleChange}
              className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              required
            />
          </div>
          <div>
            <label
              htmlFor="time"
              className="block text-sm font-medium text-gray-700"
            >
              Time Duration <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="time"
              value={formData.time}
              onChange={handleChange}
              placeholder="e.g., 9:00 AM - 10:00 AM"
              className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              required
            />
          </div>
          <div>
            <label
              htmlFor="room"
              className="block text-sm font-medium text-gray-700"
            >
              Room Number <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="room"
              value={formData.room}
              onChange={handleChange}
              placeholder="e.g., 101, Lab A"
              className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              required
            />
          </div>
          <div>
            <label
              htmlFor="class"
              className="block text-sm font-medium text-gray-700"
            >
              Class (Optional)
            </label>
            <input
              type="text"
              name="class"
              value={formData.class}
              onChange={handleChange}
              placeholder="e.g., Grade 12, Sophomore"
              className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="bg-gray-200 text-gray-800 font-semibold py-2 px-4 rounded-lg hover:bg-gray-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="bg-indigo-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-indigo-700"
            >
              Save Subject
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const CustomizeModal = ({ colors, onColorChange, onClose }) => (
  <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
    <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-sm">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Customize Colors</h2>
        <button onClick={onClose} className="text-gray-500 hover:text-gray-800">
          <i data-lucide="x" className="w-6 h-6"></i>
        </button>
      </div>
      <div className="space-y-4">
        {Object.keys(colors).map((key) => (
          <div key={key} className="flex justify-between items-center">
            <label className="capitalize text-gray-700">
              {key.replace(/([A-Z])/g, " $1").trim()}
            </label>
            <input
              type="color"
              name={key}
              value={colors[key]}
              onChange={onColorChange}
              className="w-10 h-10 rounded-md border border-gray-300 cursor-pointer"
            />
          </div>
        ))}
      </div>
      <div className="flex justify-end pt-6">
        <button
          onClick={onClose}
          className="bg-indigo-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-indigo-700"
        >
          Done
        </button>
      </div>
    </div>
  </div>
);

const ConfirmModal = ({ title, message, onConfirm, onCancel }) => (
  <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
    <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-sm text-center">
      <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-yellow-100 mb-4">
        <i data-lucide="alert-triangle" className="h-6 w-6 text-yellow-600"></i>
      </div>
      <h3 className="text-lg font-medium text-gray-900 mb-2">{title}</h3>
      <p className="text-sm text-gray-500 mb-6">{message}</p>
      <div className="flex justify-center gap-4">
        <button
          onClick={onCancel}
          className="w-full bg-gray-200 text-gray-800 font-semibold py-2 px-4 rounded-lg hover:bg-gray-300"
        >
          No, Cancel
        </button>
        <button
          onClick={onConfirm}
          className="w-full bg-red-500 text-white font-semibold py-2 px-4 rounded-lg hover:bg-red-600"
        >
          Yes, Proceed
        </button>
      </div>
    </div>
  </div>
);

ReactDOM.render(<TimetableApp />, document.getElementById("root"));
