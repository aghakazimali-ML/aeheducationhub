import Link from "next/link";
import { getCourses, teacherName, type CategoryId } from "@/lib/courses";

export function SubjectTable({ category, group }: { category: CategoryId; group?: string }) {
  const list = getCourses().filter((c) => c.category === category && (!group || c.group === group));
  const hasCode = list.some((c) => c.code);
  return (
    <table className="subject-table">
      <thead>
        <tr><th>Subject</th>{hasCode && <th>Code</th>}<th className="hide-sm">Teacher</th><th className="hide-sm">Duration</th><th><span className="sr-only">Actions</span></th></tr>
      </thead>
      <tbody>
        {list.map((c) => (
          <tr key={c.id}>
            <td><Link href={`/courses/${c.id}`}>{c.subject}</Link></td>
            {hasCode && <td>{c.code ?? "—"}</td>}
            <td className="hide-sm">{teacherName(c)}</td>
            <td className="hide-sm">{c.duration}</td>
            <td style={{ textAlign: "right" }}><Link className="btn btn-outline btn-sm" href={`/courses/${c.id}`}>View</Link></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
