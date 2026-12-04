import React, { useState, useEffect } from "react";
import axios from "axios";
import Calendar from "react-calendar";
import { API_URL } from "../config/const.js";
import { useAuth } from "../context/AuthContext";
import styled from "styled-components";
import { isSameDay } from "date-fns";
import "react-calendar/dist/Calendar.css";


// 1. 상태별 색상 정의

const STATUS_COLORS = {
    CLASS: "#946AFF", // 수업 (보라색)
    TODAY: "#6AC3E7", // 오늘 (하늘색 스티커)
};


// 2. Styled Components 정의


const StyledCalendarWrapper = styled.div`
  width: 90vw;
  max-width: 600px;
  margin: 10px auto;
  font-family: sans-serif;
  padding: 1rem;
  background-color: #f7f7f7;

  .react-calendar {
    width: 100%;
    border: 1px solid #e0e0e0;
    border-radius: 0.5rem;
    background-color: white;
    padding: 10px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  }
  
  /* 헤더 스타일 */
  .react-calendar__navigation {
    height: 60px;
    margin-bottom: 1em;
  }
  .react-calendar__navigation__label {
    font-size: 1.5rem;
    font-weight: bold;
    color: #454545;
  }
  
  /* 요일 텍스트 색상 */
  .react-calendar__month-view__weekdays {
    text-align: center;
    font-size: 0.9rem;
    font-weight: bold;
  }
  .react-calendar__month-view__weekdays__weekday:nth-child(1) abbr { /* 일요일 */
    color: #FF0000;
  }
  .react-calendar__month-view__weekdays__weekday:nth-child(7) abbr { /* 토요일 */
    color: #2E7AF2;
  }

  /* 날짜 셀 스타일 */
  .react-calendar__tile {
    max-width: 100%;
    height: 60px; 
    padding: 0;
    background: none;
    border: none;
    position: relative;
    border-radius: 0.5rem;
    
    abbr {
      font-size: 1rem;
      font-weight: normal;
    }
  }
  
  /* 이전/다음 달 날짜 */
  .react-calendar__month-view__days__day--neighboringMonth {
    color: #E0E0E0 !important;
  }
  
  /* 오늘 날짜 스타일 초기화 (스티커만 표시) */
  .react-calendar__tile--now {
    background-color: transparent; 
    border: none; 
    
    abbr {
      position: static;
      display: block;
      line-height: inherit;
      color: initial;
    }
  }

  /* Hover 스타일 */
  .react-calendar__tile:hover {
    background-color: #f0f0f0;
  }
`;

const LegendContainer = styled.div`
  display: flex;
  justify-content: flex-start;
  gap: 25px;
  margin: 10px 0 20px;
`;

const LegendItem = styled.div`
  display: flex;
  align-items: center;
  font-size: 0.9rem;
  color: #454545;
`;

const LegendDot = styled.span`
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  margin-right: 8px;
  background-color: ${({ color }) => color};
`;

// 수업일 동그란 스티커 (보라색)
const StyledClassDot = styled.div`
  background-color: ${STATUS_COLORS.CLASS};
  border-radius: 50%;
  width: 8px;
  height: 8px;
  position: absolute;
  top: 10px; 
  right: 10px;
`;

// 오늘 날짜 동그란 스티커 (하늘색)
const StyledTodayDot = styled.div`
  background-color: ${STATUS_COLORS.TODAY};
  border-radius: 50%;
  width: 8px;
  height: 8px;
  position: absolute;
  top: 10px; 
  right: 25px; 
`;



// 3. Legend 컴포넌트

const Legend = () => (
    <LegendContainer>
        <LegendItem><LegendDot color={STATUS_COLORS.CLASS} /> 수업 (보라)</LegendItem>
        <LegendItem><LegendDot color={STATUS_COLORS.TODAY} /> 오늘 (하늘)</LegendItem>
    </LegendContainer>
);

// "YYYY-MM-DD" -> 로컬 Date (new Date(string)의 UTC 해석으로 하루 밀리는 것 방지)
const parseYmd = (s) => {
    if (!s) return null;
    const [y, m, d] = String(s).split("-").map(Number);
    if (!y || !m || !d) return null;
    return new Date(y, m - 1, d);
};

// "135" -> "월수금"
const DAY_NAMES = ["일", "월", "화", "수", "목", "금", "토"];
const patternToKorean = (pattern) =>
    String(pattern ?? "")
        .split("")
        .map((n) => DAY_NAMES[Number(n)] ?? "")
        .join("");

// 4. ClassRoomPage 컴포넌트

function ClassRoomPage() {
    const [date, setDate] = useState(new Date());
    // classDates는 수업이 있는 날짜들의 Date 객체 배열.
    const [classDates, setClassDates] = useState([]);
    // 수강 중인 수업 목록 (EnrollmentInfoDto 배열)
    const [enrollments, setEnrollments] = useState([]);
    const { user } = useAuth();
    const studentId = user?.id;

    useEffect(() => {
        // 로그인 전 / 토큰 로딩 전에는 요청하지 않음
        if (!studentId) return;

        let cancelled = false;

        axios.get(`${API_URL}/enroll/studentEnrollInfo`, {
            params: { studentId, status: 1 }
        })
            .then((res) => {
                if (cancelled) return;
                const list = Array.isArray(res.data) ? res.data : [];
                const dates = [];

                list.forEach((e) => {
                    const start = parseYmd(e.startDate);
                    const end = parseYmd(e.endDate);
                    if (!start || !end) return;
                    const pattern = String(e.dayOfWeekPattern ?? "");

                    // startDate부터 endDate까지 하루씩 돌며 수업 요일만 수집
                    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
                        if (pattern.includes(String(d.getDay()))) {
                            dates.push(new Date(d));
                        }
                    }
                });

                setEnrollments(list);
                setClassDates(dates);
            })
            .catch((err) => console.error("수강 정보 불러오기 실패:", err));

        return () => { cancelled = true; };
    }, [studentId]);

    const isClassDay = (tileDate) => {
        // 수업 날짜 배열에 tileDate와 같은 날짜가 있는지 확인합니다.
        return classDates.some((classDate) => isSameDay(classDate, tileDate));
    };

    const isToday = (tileDate) => {
        // 현재 날짜와 tileDate가 같은지 확인합니다.
        return isSameDay(new Date(), tileDate);
    };

    return (
        <div id='classRoomPage' className="flex flex-col items-center w-screen font-sans">
            <div className="w-full bg-gray-200 pt-10 pb-10 px-4">
                <h1 className="font-bold text-4xl">내 수업 일정</h1>
            </div>
            <StyledCalendarWrapper>
                <Legend />
                <Calendar
                    onChange={setDate}
                    value={date}
                    calendarType="gregory"
                    showNeighboringMonth={true}
                    formatMonthYear={(locale, date) => date.toLocaleDateString(locale, { year: 'numeric', month: 'long' })}
                    formatShortWeekday={(locale, date) => date.toLocaleDateString(locale, { weekday: 'short' }).substring(0, 1)}
                    tileContent={({ date: tileDate, view }) => {
                        if (view !== "month") return null;

                        const dots = [];

                        // 1. 수업 스티커 (보라)
                        if (isClassDay(tileDate)) {
                            dots.push(<StyledClassDot key="class" />);
                        }

                        // 2. 오늘 스티커 (하늘)
                        if (isToday(tileDate)) {
                            // 수업일이면서 오늘인 경우, 두 개의 도트가 표시됩니다.
                            dots.push(<StyledTodayDot key="today" />);
                        }

                        return dots.length > 0 ? dots : null;
                    }}
                />
            </StyledCalendarWrapper>

            {/* 수강 중인 수업 목록 */}
            <div className="border border-gray-300 rounded-2xl shadow-md w-[90vw] max-w-[600px] p-6 bg-white flex flex-col gap-4 mb-10">
                <h2 className="font-bold text-2xl">수강 중인 수업</h2>
                {enrollments.length === 0 ? (
                    <p className="text-gray-500">신청한 수업이 없어요.</p>
                ) : (
                    enrollments.map((e) => (
                        <div key={e.enrollmentId} className="border border-gray-300 rounded-xl p-4 flex flex-col gap-1">
                            <div className="flex items-center justify-between">
                                <span className="font-semibold text-lg">{e.subjectName}</span>
                                <span className="text-sm text-gray-600">남은 횟수 {e.leftCount}/{e.count}</span>
                            </div>
                            <div className="text-sm text-gray-700">강사: {e.teacherName}</div>
                            <div className="text-sm text-gray-700">요일: {patternToKorean(e.dayOfWeekPattern)}</div>
                            <div className="text-sm text-gray-700">기간: {e.startDate} ~ {e.endDate}</div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}

export default ClassRoomPage;