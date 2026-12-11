import { jsPDF } from 'jspdf';
import { formatDateTime, formatDuration } from './formatters';

export const exportAttemptToPdf = (attempt) => {
  if (!attempt) return;

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 42;
  const maxWidth = pageWidth - margin * 2;
  let y = 48;

  const ensureSpace = (needed = 40) => {
    if (y + needed > doc.internal.pageSize.getHeight() - 48) {
      doc.addPage();
      y = 48;
    }
  };

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(76, 29, 149);
  doc.text('PDF2Quiz AI — Quiz Performance Report', margin, y);
  y += 24;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(40, 40, 40);
  doc.text(`Quiz: ${attempt.quizTitle || 'Untitled Quiz'}`, margin, y);
  y += 16;
  doc.text(`Completed: ${formatDateTime(attempt.completedAt)}`, margin, y);
  y += 16;
  doc.text(
    `Score: ${attempt.score}/${attempt.totalMarks} (${attempt.percentage}%) | Accuracy: ${attempt.accuracy}% | Time: ${formatDuration(attempt.timeTaken)} | Status: ${attempt.passed ? 'PASSED' : 'NEEDS REVISION'}`,
    margin,
    y
  );
  y += 26;

  doc.setDrawColor(200, 200, 215);
  doc.line(margin, y, pageWidth - margin, y);
  y += 20;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Detailed Answer Review', margin, y);
  y += 20;

  (attempt.answers || []).forEach((item, index) => {
    ensureSpace(95);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(20, 20, 35);
    const qLines = doc.splitTextToSize(`Q${index + 1} [${item.topic || 'General'}]: ${item.question}`, maxWidth);
    doc.text(qLines, margin, y);
    y += qLines.length * 14 + 4;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(item.isCorrect ? 16 : 185, item.isCorrect ? 120 : 28, item.isCorrect ? 80 : 28);
    const userAnsText = item.isUnanswered ? 'Unanswered' : item.userAnswer;
    const ansLines = doc.splitTextToSize(`Your Answer: ${userAnsText} (${item.isCorrect ? 'Correct' : 'Incorrect'})`, maxWidth);
    doc.text(ansLines, margin + 10, y);
    y += ansLines.length * 13 + 3;

    doc.setTextColor(40, 40, 50);
    const corrLines = doc.splitTextToSize(`Correct Answer: ${item.correctAnswer}`, maxWidth);
    doc.text(corrLines, margin + 10, y);
    y += corrLines.length * 13 + 3;

    if (item.explanation) {
      doc.setTextColor(90, 95, 110);
      const expLines = doc.splitTextToSize(`Explanation: ${item.explanation}`, maxWidth);
      doc.text(expLines, margin + 10, y);
      y += expLines.length * 13 + 8;
    } else {
      y += 8;
    }
  });

  const safeTitle = (attempt.quizTitle || 'quiz-result').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
  doc.save(`${safeTitle}-report.pdf`);
};
