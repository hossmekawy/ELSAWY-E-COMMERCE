from django.urls import path
from .views import QuoteRequestCreateView, AdminQuoteListView, AdminQuoteDetailView, AdminQuoteRespondView

urlpatterns = [
    path('quotes/request/', QuoteRequestCreateView.as_view(), name='quote-request'),
    path('admin/quotes/', AdminQuoteListView.as_view(), name='admin-quote-list'),
    path('admin/quotes/<int:pk>/', AdminQuoteDetailView.as_view(), name='admin-quote-detail'),
    path('admin/quotes/<int:pk>/respond/', AdminQuoteRespondView.as_view(), name='admin-quote-respond'),
]
