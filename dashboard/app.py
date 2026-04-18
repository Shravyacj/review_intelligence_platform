import streamlit as st
import pandas as pd
import requests
import plotly.express as px

st.set_page_config(page_title="Review Intelligence Platform", layout="wide")
st.title("📊 Customer Review Intelligence Platform")

API_BASE = "http://localhost:8000"

# Session state
if "session_id" not in st.session_state:
    st.session_state.session_id = None
if "analysis_done" not in st.session_state:
    st.session_state.analysis_done = False
if "results_data" not in st.session_state:
    st.session_state.results_data = None

st.sidebar.header("Data Ingestion")
option = st.sidebar.radio("Choose input method", ["CSV/JSON Upload", "Paste Reviews"])

if option == "CSV/JSON Upload":
    uploaded = st.sidebar.file_uploader("Upload reviews file", type=["csv", "json"])
    if uploaded:
        files = {"file": uploaded}
        try:
            resp = requests.post(f"{API_BASE}/ingest/csv", files=files, timeout=10)
            if resp.status_code == 200:
                st.session_state.session_id = resp.json()["session_id"]
                st.session_state.analysis_done = False
                st.session_state.results_data = None
                st.sidebar.success(f"Uploaded! Session: {st.session_state.session_id}")
            else:
                st.sidebar.error(f"Upload failed: {resp.status_code}")
        except Exception as e:
            st.sidebar.error(f"Connection error: {e}")

elif option == "Paste Reviews":
    text_area = st.sidebar.text_area("Paste one review per line", height=200)
    if st.sidebar.button("Process"):
        lines = [l.strip() for l in text_area.split("\n") if l.strip()]
        if lines:
            reviews = [{"review_text": line, "rating": 3} for line in lines]
            try:
                resp = requests.post(f"{API_BASE}/ingest/paste", json=reviews, timeout=10)
                if resp.status_code == 200:
                    st.session_state.session_id = resp.json()["session_id"]
                    st.session_state.analysis_done = False
                    st.session_state.results_data = None
                    st.sidebar.success(f"Processed {len(lines)} reviews! Session: {st.session_state.session_id}")
                else:
                    st.sidebar.error(f"Server error: {resp.status_code}")
            except Exception as e:
                st.sidebar.error(f"Connection error: {e}")

# Main area
if st.session_state.session_id:
    col1, col2 = st.columns(2)
    with col1:
        if st.button("🚀 Run Analysis"):
            with st.spinner("Analyzing reviews..."):
                try:
                    resp = requests.post(f"{API_BASE}/analyze/{st.session_state.session_id}", timeout=30)
                    if resp.status_code == 200:
                        st.session_state.analysis_done = True
                        st.success("Analysis complete! Click 'Load Results' to view.")
                    else:
                        st.error(f"Analysis failed: {resp.status_code}")
                except Exception as e:
                    st.error(f"Error: {e}")
    with col2:
        if st.button("📊 Load Results"):
            if not st.session_state.analysis_done:
                st.warning("Please run analysis first.")
            else:
                try:
                    resp = requests.get(f"{API_BASE}/results/{st.session_state.session_id}", timeout=10)
                    if resp.status_code == 200:
                        st.session_state.results_data = resp.json()
                        st.success("Results loaded!")
                    else:
                        st.error(f"Failed to load results: {resp.status_code}")
                except Exception as e:
                    st.error(f"Error: {e}")

    # Display results if available
    if st.session_state.results_data:
        data = st.session_state.results_data
        
        # Metrics row
        st.subheader("📈 Dashboard")
        m1, m2, m3 = st.columns(3)
        total_reviews = data.get("total_reviews", 0)
        human_queue = data.get("human_review_count", 0)
        trend_alerts = len(data.get("trends", {}).get("emerging_issues", []))
        m1.metric("Total Reviews", total_reviews)
        m2.metric("Human Review Queue", human_queue)
        m3.metric("Trend Alerts", trend_alerts)
        
        # Critical alerts
        st.subheader("🚨 Critical Alerts")
        if data.get("trends", {}).get("packaging_trend_detected"):
            st.error("⚠️ **CRITICAL:** Packaging complaints have increased significantly! (Seeded trend detected)")
        
        emerging = data.get("trends", {}).get("emerging_issues", [])
        if emerging:
            for issue in emerging:
                with st.expander(f"📌 {issue['aspect'].capitalize()} - {issue['severity']} Severity"):
                    st.write(f"**Complaint increase:** {issue['previous_rate']*100:.1f}% → {issue['recent_rate']*100:.1f}%")
                    st.write(f"**Scope:** {issue.get('scope', 'unknown')}")
                    st.write(f"**Recommendation:** {issue.get('recommendation', 'Monitor closely')}")
        else:
            st.info("No emerging issues detected.")
        
        # Feature sentiment chart
        st.subheader("🔍 Feature Sentiment Breakdown")
        aspect_counts = {"positive": {}, "neutral": {}, "negative": {}}
        for review in data.get("analysis", []):
            for asp in review.get("aspects", []):
                aspect = asp["aspect"]
                sentiment = asp["sentiment"]
                if sentiment in aspect_counts:
                    aspect_counts[sentiment][aspect] = aspect_counts[sentiment].get(aspect, 0) + 1
        
        chart_data = []
        for sentiment, aspects in aspect_counts.items():
            for aspect, count in aspects.items():
                if count > 0:
                    chart_data.append({"Aspect": aspect.capitalize(), "Sentiment": sentiment.capitalize(), "Count": count})
        if chart_data:
            df_chart = pd.DataFrame(chart_data)
            fig = px.bar(df_chart, x="Aspect", y="Count", color="Sentiment", barmode="group",
                         color_discrete_map={"Positive": "green", "Neutral": "gray", "Negative": "red"})
            st.plotly_chart(fig, use_container_width=True)
        else:
            st.info("No aspect-level sentiments extracted.")
        
        # Actionable Recommendations
        st.subheader("✅ Actionable Recommendations")
        recommendations = []
        aspect_neg_counts = {}
        for review in data.get("analysis", []):
            for asp in review.get("aspects", []):
                if asp["sentiment"] == "negative":
                    aspect = asp["aspect"]
                    aspect_neg_counts[aspect] = aspect_neg_counts.get(aspect, 0) + 1
        
        total = data.get("total_reviews", 1)
        for aspect, count in aspect_neg_counts.items():
            rate = count / total
            if rate >= 0.15:  # 15% complaint rate threshold
                priority = "HIGH" if rate > 0.25 else "MEDIUM"
                recommendations.append({
                    "Aspect": aspect.capitalize(),
                    "Complaints": count,
                    "Percentage": f"{rate*100:.0f}%",
                    "Priority": priority,
                    "Action": f"Investigate {aspect} quality / process. {'Immediate action required.' if priority == 'HIGH' else 'Monitor and plan improvement.'}"
                })
        if recommendations:
            df_rec = pd.DataFrame(recommendations)
            st.dataframe(df_rec, use_container_width=True)
        else:
            st.success("No major issues detected. Keep monitoring.")
        
        # Human review queue
        st.subheader("👁️ Needs Human Review (Sarcastic/Ambiguous)")
        human_reviews = [r for r in data.get("analysis", []) if r.get("overall_sentiment") == "NEEDS_HUMAN_REVIEW"]
        if human_reviews:
            df_human = pd.DataFrame(human_reviews)
            cols_to_show = ["review_text", "is_sarcastic", "confidence"]
            available_cols = [c for c in cols_to_show if c in df_human.columns]
            if available_cols:
                st.dataframe(df_human[available_cols], use_container_width=True)
            else:
                st.dataframe(df_human, use_container_width=True)
        else:
            st.success("✅ No reviews flagged for human review.")
        
        # All reviews table
        with st.expander("📋 All Reviews (with sentiment)"):
            all_reviews = []
            for r in data.get("analysis", []):
                all_reviews.append({
                    "Review": r.get("review_text", "")[:120],
                    "Sentiment": r.get("overall_sentiment", "unknown"),
                    "Confidence": r.get("confidence", 0)
                })
            if all_reviews:
                st.dataframe(pd.DataFrame(all_reviews), use_container_width=True)
        
        # Download report
        import json
        st.download_button(
            label="📥 Download Report (JSON)",
            data=json.dumps(data, indent=2),
            file_name="review_report.json",
            mime="application/json"
        )
else:
    st.info("👈 Please upload or paste reviews using the sidebar to begin.")