import { useEffect, useState } from "react";
import { Toast } from "../../../components/Toast";
import { getStudentsByTest } from "../../../api/onlineTestApi";
import { useNavigate, useParams } from "react-router-dom";

interface StudentTest {
  studentId: string;
  name: string;
  email: string;
  year: string;
  division?: string;
  semester?: string;
  status: "SUBMITTED" | "IN_PROGRESS" | "EVALUATED";
  marks?: number;
}

const CheckTest = () => {
  const navigate = useNavigate();

  const [students, setStudents] = useState<StudentTest[]>([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error" | "info";
  } | null>(null);

  const { testId, testname } = useParams();

  const fetchStudents = async () => {
    if (!testId) return;

    setLoading(true);
    const response = await getStudentsByTest(testId);

    if (!response.success) {
      setToast({
        message: response.error || "Failed to fetch students",
        type: "error",
      });
      setLoading(false);
      return;
    }

    const mappedStudents: StudentTest[] = (response.data || []).map(
      (item: any) => ({
        studentId: item.student.id,
        name: item.student.fullname,
        email: item.student.email,
        year: item.student.year,
        division: item.student.division,
        semester: item.student.semester,
        status: item.status || "SUBMITTED",
        marks: item.totalMarks,
      })
    );

    setStudents(mappedStudents);
    setLoading(false);
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const getStatusBadge = (status: StudentTest["status"]) => {
    switch (status) {
      case "SUBMITTED":
        return "bg-green-600 !text-white";
      case "IN_PROGRESS":
        return "bg-yellow-500 !text-black";
      case "EVALUATED":
        return "bg-gray-500 !text-white";
      default:
        return "bg-gray-400 !text-white";
    }
  };

  return (
    <>
      <div className="mt-10">
        {/* ================= HEADER ================= */}
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white">
            Check Test – {testname}
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Review student attempts and results
          </p>
        </div>

        {/* ================= CONTENT ================= */}
        {loading ? (
          <p className="text-gray-600 dark:text-gray-400">
            Loading students...
          </p>
        ) : students.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-xl p-6 text-center text-gray-500
                          dark:bg-black/30 dark:border-gray-800 dark:text-gray-400">
            No students found for this test
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white
                          dark:border-gray-800 dark:bg-black/30">
            <table className="w-full text-sm text-left">
              {/* ================= TABLE HEAD ================= */}
              <thead className="bg-gray-100 text-gray-600 uppercase text-xs
                               dark:bg-black/50 dark:text-gray-400">
                <tr>
                  <th className="px-6 py-4">#</th>
                  <th className="px-6 py-4">Student Name</th>
                  <th className="px-6 py-4">Email</th>
                  <th className="px-6 py-4">Year</th>
                  <th className="px-6 py-4">Division</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Marks</th>
                  <th className="px-6 py-4 text-right">Action</th>
                </tr>
              </thead>

              {/* ================= TABLE BODY ================= */}
              <tbody>
                {students.map((student, index) => (
                  <tr
                    key={student.studentId}
                    className="border-t border-gray-200 hover:bg-gray-50 transition
                               dark:border-gray-800 dark:hover:bg-white/5"
                  >
                    <td className="px-6 py-4 text-gray-600 dark:text-gray-400">
                      {index + 1}
                    </td>

                    <td className="px-6 py-4 font-medium text-gray-900 dark:text-white">
                      {student.name}
                    </td>

                    <td className="px-6 py-4 text-gray-700 dark:text-gray-300">
                      {student.email}
                    </td>

                    <td className="px-6 py-4 text-gray-700 dark:text-gray-300">
                      {student.year}
                    </td>

                    <td className="px-6 py-4 text-gray-700 dark:text-gray-300">
                      {student.division || "-"}
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusBadge(
                          student.status
                        )}`}
                      >
                        {student.status}
                      </span>
                    </td>

                        <td className="px-6 py-4 text-gray-700 dark:text-gray-300">
                            {student.marks || "-"}
                        </td>
                    <td className="px-6 py-4 text-right">
                      {(student.status === "SUBMITTED" || student.status === "EVALUATED") ? (
                        student.marks === null || student.marks === undefined ? (
                          /* GIVE MARKS */
                          <button
                            className="px-4 py-2 bg-green-600 hover:bg-green-900 !text-white rounded-lg text-xs transition"
                            onClick={() => {
                              navigate(
                                `/dashboard/tests/test-result/${testname}/${student.name}/${testId}/${student.studentId}`
                              );
                            }}
                          >
                            Give Marks
                          </button>
                        ) : (
                          /* EDIT MARKS */
                          <button
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-900 !text-white rounded-lg text-sm transition"
                            onClick={() => {
                              navigate(
                                `/dashboard/tests/test-result/${testname}/${student.name}/${testId}/${student.studentId}?edit=true`
                              );
                            }}
                          >
                            Edit Marks
                          </button>
                        )
                      ) : (
                        <span className="text-gray-400 dark:text-gray-500 text-xs">—</span>
                      )}
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ================= TOAST ================= */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </>
  );
};

export default CheckTest;
